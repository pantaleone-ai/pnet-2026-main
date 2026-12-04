import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getIdentifier, rateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import {
  CHAT_MAX_MESSAGE_LENGTH,
  chatPayloadSchema,
  trimHistoryForModel,
} from "@/lib/validations/chat";
import {
  MIN_LEXICAL_SCORE,
  docKey,
  findDocsBySlugs,
  fuseRanks,
  searchChatCorpus,
  type ChatRetrievalHit,
} from "@/lib/chat-retrieval";
import { matchIntent, type ChatIntent } from "@/lib/chat-intents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const MAX_BODY_BYTES = 32 * 1024;
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RETRIEVAL_TOP_K = 5;
// Semantic rerank pool: lexical shortlist size before embedding rerank.
// Bounded to keep per-request embedding cost and latency predictable.
const RERANK_POOL = 8;
// Skip the embedding rerank entirely when the lexical top hit is already
// decisive (title + slug + description on one term scores 24; 30 means
// multi-signal agreement). Fusion preserves lexical winners anyway, so the
// extra embedding call buys nothing on these queries — it only burns CPU.
const STRONG_LEXICAL_SCORE = 30;
// Set CHAT_NO_RERANK=1 to force lexical order (debugging / eval baseline).
const RERANK_ENABLED = process.env.CHAT_NO_RERANK !== "1";
const EMBED_TEXT_CHARS = 500;
// Primary generation model (Workers AI). OpenAI remains as an optional
// secondary when Workers AI is unreachable; extractive fallback is last.
const CHAT_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const EMBED_MODEL = "@cf/qwen/qwen3-embedding-0.6b";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const SITE_URL = "https://www.pantaleone.net";
// Kill switches (env): CHAT_NO_RERANK=1 forces lexical order.
// CHAT_VECTORIZE=0 disables the Vectorize index leg (experiment branch:
// default ON to measure the compact-vector + per-query-fallback recipe;
// keep ON only if the 50-question eval beats the 20/20 lexical baseline).
const VECTORIZE_ENABLED = process.env.CHAT_VECTORIZE !== "0";
const VECTORIZE_TOP_K = 12;
// Per-query fallback: the index leg runs only when the lexical top hit is
// weak (below a bare title match). Strong lexical matches skip the extra
// latency/cost; weak ones get semantic rescue.
const WEAK_LEXICAL_TOP_SCORE = 10;

type ChatBindings = {
  ai: CloudflareAI | null;
  vectorize: CloudflareVectorize | null;
  kv: CloudflareKV | null;
  waitUntil: ((p: Promise<unknown>) => void) | null;
};

async function getChatBindings(): Promise<ChatBindings> {
  const empty: ChatBindings = {
    ai: null,
    vectorize: null,
    kv: null,
    waitUntil: null,
  };
  try {
    const context = (await getCloudflareContext({
      async: true,
    })) as unknown as {
      env?: Partial<CloudflareEnv>;
      ctx?: { waitUntil?: (p: Promise<unknown>) => void };
    };
    return {
      ai: context?.env?.AI ?? null,
      vectorize: context?.env?.VECTORIZE ?? null,
      kv: context?.env?.CHAT_ANALYTICS ?? null,
      waitUntil: context?.ctx?.waitUntil ?? null,
    };
  } catch {
    // Local dev without the Cloudflare runtime: no bindings.
    return empty;
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Single batched embedding call. Returns one vector per input text, in
 * order. Throws on shape mismatch so callers keep lexical order.
 */
async function embedTexts(
  ai: CloudflareAI,
  texts: string[],
): Promise<number[][]> {
  const result = (await ai.run(EMBED_MODEL, { text: texts })) as {
    shape?: number[];
    data?: number[][];
  };
  const vectors = result?.data;
  if (!Array.isArray(vectors) || vectors.length !== texts.length) {
    throw new Error("Unexpected embedding response shape");
  }
  return vectors;
}

function orderByCosine(
  pool: ChatRetrievalHit[],
  queryVector: number[],
  vectors: number[][],
): ChatRetrievalHit[] {
  return pool
    .map((hit, i) => ({
      hit,
      similarity: cosineSimilarity(queryVector, vectors[i] ?? []),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .map(({ hit }) => hit);
}

function lengthBucket(n: number): "short" | "medium" | "long" {
  if (n < 30) return "short";
  if (n < 100) return "medium";
  return "long";
}

function hashQuery(q: string): string {
  let h = 0x811c9dc5;
  const s = q.trim().toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

function bucketMs(n: number): "fast" | "ok" | "slow" | "stalled" {
  if (n < 1000) return "fast";
  if (n < 3000) return "ok";
  if (n < 10000) return "slow";
  return "stalled";
}

/** First path segment only — page-set analytics without page fingerprinting. */
function routeGroup(pathname: string | undefined): string {
  if (!pathname || !pathname.startsWith("/")) return "(unknown)";
  const seg = pathname.split("/").filter(Boolean)[0];
  return seg ? `/${seg}` : "/";
}

export type TurnReport = {
  path: string;
  model?: string;
  promptTokens?: number | null;
  completionTokens?: number | null;
};

/**
 * Usage analytics (Stage 2 foundation). Per-turn aggregates plus
 * zero-result query capture (raw text ≤200 chars, owner-approved for
 * search-term mining). Best-effort: analytics never breaks chat.
 * Keys expire after 90 days.
 */
async function recordAnalytics(
  kv: CloudflareKV,
  entry: TurnReport & {
    sources: number;
    promptChars: number;
    promptBucket: "short" | "medium" | "long";
    retrievalMs: number;
    serverMs: number;
    zeroResult: boolean;
    question: string;
    via: "suggestion" | "typed" | "retry";
    route: string;
    depthBucket: "first" | "followup" | "deep";
  },
): Promise<void> {
  const TTL = 90 * 24 * 3600;
  const day = new Date().toISOString().slice(0, 10);
  try {
    const dayKey = `day:${day}`;
    const cur = JSON.parse((await kv.get(dayKey)) ?? "{}") as Record<
      string,
      unknown
    >;
    const bump = (obj: unknown, key: string) => {
      const m = (obj ?? {}) as Record<string, number>;
      m[key] = (m[key] ?? 0) + 1;
      return m;
    };
    const paths = bump(cur.paths, entry.path);
    const models = entry.model ? bump(cur.models, entry.model) : cur.models ?? {};
    const via = bump(cur.via, entry.via);
    const depth = bump(cur.depth, entry.depthBucket);
    const routes = bump(cur.routes, entry.route);
    const latency = bump(cur.latency, bucketMs(entry.serverMs));
    const suggByRoute =
      entry.via === "suggestion" ? bump(cur.suggByRoute, entry.route) : (cur.suggByRoute ?? {});
    await kv.put(
      dayKey,
      JSON.stringify({
        turns: ((cur.turns as number) ?? 0) + 1,
        paths,
        models,
        via,
        depth,
        routes,
        latency,
        suggByRoute,
        zeroResults: ((cur.zeroResults as number) ?? 0) + (entry.zeroResult ? 1 : 0),
      }),
      { expirationTtl: TTL },
    );
    if (entry.zeroResult) {
      const zkey = `zero:${day}:${hashQuery(entry.question)}`;
      const z = JSON.parse((await kv.get(zkey)) ?? "{}") as Record<
        string,
        unknown
      >;
      await kv.put(
        zkey,
        JSON.stringify({
          q: entry.question,
          n: ((z.n as number) ?? 0) + 1,
          first: (z.first as number) ?? Date.now(),
        }),
        { expirationTtl: TTL },
      );
    }
  } catch {
    // Analytics is observability, not the product path.
  }
}

const limiter = rateLimit({
  interval: RATE_LIMIT_WINDOW_MS,
  uniqueTokenPerInterval: 1000,
});

function toSourceUrl(item: { type: string; slug: string; category?: string }): string {
  if (item.type === "blog") return `${SITE_URL}/blog/${item.slug}`;
  if (item.category) return `${SITE_URL}/shop/${item.category}/${item.slug}`;
  return `${SITE_URL}/shop`;
}

function buildContext(results: ChatRetrievalHit[]) {
  return results.slice(0, RETRIEVAL_TOP_K).map((r) => ({
    title: r.title,
    type: r.type,
    url: toSourceUrl({ type: r.type, slug: r.slug, category: r.category }),
    excerpt: r.excerpt || "",
  }));
}

const SYSTEM_PROMPT = [
  "You are Pantaleone Chat, the site assistant for https://www.pantaleone.net.",
  "Answer in direct, plain language using ONLY the site context provided.",
  "If the context does not contain the answer, say so and point to",
  "https://www.pantaleone.net/contact.",
  "Relevance check before answering: if none of the sources actually answer",
  "the question (for example hiring, pricing, contact details, or anything",
  "off-topic), say you cannot help from site content and point to the contact",
  "page. Never force an answer from unrelated sources.",
  "Never invent URLs, prices, dates, or facts. Cite the source titles you used.",
].join(" ");

function sseEncode(payload: unknown): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

const FALLBACK_LINES = [
  "I could not find that on https://www.pantaleone.net.",
  "Try different words, or ask via https://www.pantaleone.net/contact.",
];

/**
 * Deterministic intent answers stream in the same SSE shape as every other
 * path (sources event, delta chunks, [DONE]) so the client treats them
 * identically. No model call, no retrieval — same contract, zero latency.
 */
function streamIntent(intent: ChatIntent): Response {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        sseEncode({ sources: intent.sources }),
      );
      const full = intent.reply;
      const chunkSize = 120;
      for (let i = 0; i < full.length; i += chunkSize) {
        controller.enqueue(sseEncode({ delta: full.slice(i, i + chunkSize) }));
      }
      controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { ...NO_STORE, "Content-Type": "text/event-stream" },
  });
}

function streamExtractiveFallback(
  question: string,
  context: ReturnType<typeof buildContext>,
): Response {
  const lines =
    context.length > 0
      ? [
          `Based on https://www.pantaleone.net, here is what I found for "${question}":`,
          "",
          ...context.map(
            (c, i) => `${i + 1}. ${c.title} — ${c.excerpt || c.url}`,
          ),
          "",
          "Ask a follow-up, or use the contact page for anything not covered above.",
        ]
      : [...FALLBACK_LINES];

  logger.info("chat turn", {
    context: "chat-api",
    meta: {
      path: "fallback",
      sources: context.length,
      promptChars: question.length,
    },
  });

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(sseEncode({ sources: context }));
      const full = lines.join("\n");
      const chunkSize = 120;
      for (let i = 0; i < full.length; i += chunkSize) {
        controller.enqueue(
          sseEncode({ delta: full.slice(i, i + chunkSize) }),
        );
      }
      controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      ...NO_STORE,
      "Content-Type": "text/event-stream",
      "X-Chat-Fallback": "extractive",
    },
  });
}

/**
 * Primary generation path: Workers AI chat model with streaming.
 * Accepts both the Workers AI SSE shape ({ response }) and the
 * OpenAI shape ({ choices[0].delta.content }) so gateway-proxied
 * responses keep working without code changes.
 */
async function streamFromWorkersAI(
  ai: CloudflareAI,
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
  context: ReturnType<typeof buildContext>,
  signal?: AbortSignal,
): Promise<Response> {
  const contextBlock = context
    .map((c) => `SOURCE: ${c.title} (${c.url})\n${c.excerpt}`)
    .join("\n\n");

  const upstream = (await ai.run(
    CHAT_MODEL,
    {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "system",
          content: `Site context (do not repeat verbatim):\n${contextBlock || "(no matching site content)"}`,
        },
        ...history,
        { role: "user", content: message },
      ],
      stream: true,
      max_tokens: 800,
    },
  )) as unknown as ReadableStream<Uint8Array>;

  if (!upstream) throw new Error("Empty Workers AI stream");

  const sourcesChunk = sseEncode({ sources: context });
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(sourcesChunk);
      const reader = upstream.getReader();
      const decoder = new TextDecoder();
      let emitted = "";
      try {
        for (;;) {
          // Client went away mid-stream: stop relaying instead of draining
          // the model output into the void.
          if (signal?.aborted) break;
          const { done, value } = await reader.read();
          if (done) break;
          const text = decoder.decode(value, { stream: true });
          for (const line of text.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data) as {
                response?: string;
                choices?: { delta?: { content?: string } }[];
              };
              const delta =
                json.response ?? json.choices?.[0]?.delta?.content ?? "";
              if (delta) {
                emitted += delta;
                controller.enqueue(sseEncode({ delta }));
              }
            } catch {
              // Ignore non-JSON keepalive chunks.
            }
          }
        }
        if (!emitted.trim()) {
          // Observed in production: the model occasionally returns an empty
          // completion (short/greeting prompts, no usable context). Never
          // ship a blank bubble — fall back deterministically and log it.
          logger.warn("Workers AI returned empty completion, using fallback", {
            context: "chat-api",
            meta: { promptChars: message.length, sources: context.length },
          });
          for (const line of FALLBACK_LINES) {
            controller.enqueue(sseEncode({ delta: `${line}\n` }));
          }
        }
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        logger.error("Workers AI stream relay failed", error, {
          context: "chat-api",
        });
        controller.close();
      } finally {
        logger.info("chat turn", {
          context: "chat-api",
          meta: {
            path: "workers-ai",
            model: CHAT_MODEL,
            sources: context.length,
            promptChars: message.length,
          },
        });
      }
    },
  });

  return new Response(stream, {
    headers: { ...NO_STORE, "Content-Type": "text/event-stream" },
  });
}

async function streamFromOpenAI(
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
  context: ReturnType<typeof buildContext>,
  signal?: AbortSignal,
): Promise<Response> {
  const contextBlock = context
    .map((c) => `SOURCE: ${c.title} (${c.url})\n${c.excerpt}`)
    .join("\n\n");

  const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    signal,
    body: JSON.stringify({
      model: OPENAI_MODEL,
      stream: true,
      max_tokens: 800,
      stream_options: { include_usage: true },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "system",
          content: `Site context (do not repeat verbatim):\n${contextBlock || "(no matching site content)"}`,
        },
        ...history,
        { role: "user", content: message },
      ],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    logger.error("OpenAI chat upstream error", undefined, {
      context: "chat-api",
      meta: { status: upstream.status },
    });
    return streamExtractiveFallback(message, context);
  }

  const sourcesChunk = sseEncode({ sources: context });
  // Token usage arrives in the final streamed chunk when
  // stream_options.include_usage is set. Logged for cost visibility
  // (Stage 1: observability only, no billing).
  let promptTokens: number | null = null;
  let completionTokens: number | null = null;
  let emitted = "";
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(sourcesChunk);
      const reader = upstream.body!.getReader();
      const decoder = new TextDecoder();
      try {
        for (;;) {
          // Client went away mid-stream: stop relaying instead of draining
          // the model output into the void.
          if (signal?.aborted) break;
          const { done, value } = await reader.read();
          if (done) break;
          const text = decoder.decode(value, { stream: true });
          for (const line of text.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data);
              const delta: string =
                json?.choices?.[0]?.delta?.content ?? "";
              if (delta) {
                emitted += delta;
                controller.enqueue(sseEncode({ delta }));
              }
              if (json?.usage) {
                promptTokens = json.usage.prompt_tokens ?? null;
                completionTokens = json.usage.completion_tokens ?? null;
              }
            } catch {
              // Ignore non-JSON keepalive chunks.
            }
          }
        }
        if (!emitted.trim()) {
          for (const line of FALLBACK_LINES) {
            controller.enqueue(sseEncode({ delta: `${line}\n` }));
          }
        }
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        logger.error("Chat stream relay failed", error, {
          context: "chat-api",
        });
        controller.close();
      } finally {
        logger.info("chat turn", {
          context: "chat-api",
          meta: {
            path: "model",
            model: OPENAI_MODEL,
            promptTokens,
            completionTokens,
            sources: context.length,
            promptChars: message.length,
          },
        });
      }
    },
  });

  return new Response(stream, {
    headers: { ...NO_STORE, "Content-Type": "text/event-stream" },
  });
}

export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST." },
    { status: 405, headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  const requestStart = Date.now();
  // Bindings first: a local context read (no I/O) that also provides
  // waitUntil, so even rejected requests can record error counters.
  const bindings = await getChatBindings();
  const { kv, waitUntil } = bindings;

  const countError = (kind: "r429" | "e500") => {
    if (!kv) return;
    const task = (async () => {
      try {
        const day = new Date().toISOString().slice(0, 10);
        const key = `day:${day}`;
        const cur = JSON.parse((await kv.get(key)) ?? "{}") as Record<
          string,
          unknown
        >;
        const errors = (cur.errors ?? {}) as Record<string, number>;
        errors[kind] = (errors[kind] ?? 0) + 1;
        await kv.put(
          key,
          JSON.stringify({ ...cur, errors }),
          { expirationTtl: 90 * 24 * 3600 },
        );
      } catch {
        // Error accounting must never break error responses.
      }
    })();
    if (waitUntil) {
      try {
        waitUntil(task);
        return;
      } catch {
        // fall through to floating promise
      }
    }
    void task.catch(() => {});
  };

  try {
    const identifier = getIdentifier(request);
    try {
      await limiter.check(RATE_LIMIT_MAX, identifier);
    } catch {
      countError("r429");
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: NO_STORE },
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Payload too large." },
        { status: 413, headers: NO_STORE },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = chatPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues.map((i) => i.message).join(", "),
        },
        { status: 400, headers: NO_STORE },
      );
    }

    const { message, history, via, route } = parsed.data;
    void CHAT_MAX_MESSAGE_LENGTH;

    // Abandoned streams burned 5.8 s of CPU in 48h: the client is gone but
    // generation + KV/D1 persistence kept running. Bail out early whenever
    // the disconnect is already known, and re-check before each expensive
    // step below.
    const signal = request.signal;
    const clientGone = () =>
      NextResponse.json(
        { error: "Client disconnected." },
        { status: 499, headers: NO_STORE },
      );
    if (signal.aborted) return clientGone();

    const { ai, vectorize } = bindings;

    const requestElapsed = () => Date.now() - requestStart;
    let context: ReturnType<typeof buildContext> = [];

    // Usage analytics: one structured KV record per turn (90-day TTL),
    // written when the generation path is chosen — not when the stream
    // finishes — so abandoned streams (navigation, early cancel) still
    // count. Token counts remain log-only. Raw question text (≤200 chars)
    // is stored owner-approved for zero-result search-term mining.
    let kvMissingWarned = false;
    const schedule = (r: TurnReport & { zeroResult?: boolean }) => {
      // No analytics for abandoned turns: the disconnect is already known,
      // so skip the KV read-modify-write entirely.
      if (signal.aborted) return;
      if (!kv) {
        if (!kvMissingWarned) {
          kvMissingWarned = true;
          logger.warn("CHAT_ANALYTICS binding missing, skipping usage record", {
            context: "chat-api",
          });
        }
        return;
      }
      const historyLen = history?.length ?? 0;
      const task = recordAnalytics(kv, {
        ...r,
        sources: context.length,
        promptChars: message.length,
        promptBucket: lengthBucket(message.length),
        retrievalMs: requestElapsed(),
        serverMs: requestElapsed(),
        // Intent answers bypass retrieval (context stays empty), so they
        // must never count as zero-result — the caller overrides this.
        zeroResult: r.zeroResult ?? context.length === 0,
        question: message.slice(0, 200),
        via: via ?? "typed",
        route: routeGroup(route),
        depthBucket:
          historyLen <= 0 ? "first" : historyLen <= 3 ? "followup" : "deep",
      });
      if (waitUntil) {
        try {
          waitUntil(task);
          return;
        } catch {
          // fall through to floating promise
        }
      }
      void task.catch(() => {});
    };

    // Deterministic intents run before retrieval: greetings, catalog
    // browsing, hiring/contact, and services overviews must never depend
    // on lexical luck. Same SSE shape as every other answer.
    const intent = matchIntent(message);
    if (intent) {
      schedule({ path: "intent", model: intent.id, zeroResult: false });
      return streamIntent(intent);
    }

    const lexical = searchChatCorpus(message);
    if (signal.aborted) return clientGone();
    let ranked = lexical;
    let embRank: Map<string, number> | null = null;
    // Strong lexical winners skip the embedding rerank: fusion preserves
    // them anyway, so the extra AI call only burns CPU on decided queries.
    const lexicalTopPre = lexical[0]?.score ?? 0;
    if (
      RERANK_ENABLED &&
      ai &&
      lexical.length > 1 &&
      lexicalTopPre < STRONG_LEXICAL_SCORE
    ) {
      try {
        const pool = lexical.slice(0, RERANK_POOL);
        const vectors = await embedTexts(ai, [
          message.slice(0, EMBED_TEXT_CHARS),
          ...pool.map((h) =>
            `${h.title}\n${h.description}\n${h.excerpt}`.slice(
              0,
              EMBED_TEXT_CHARS,
            ),
          ),
        ]);
        const queryVector = vectors[0];
        if (!queryVector) throw new Error("Missing query embedding");
        const lists: ChatRetrievalHit[][] = [
          pool,
          // Lexical evidence counts twice: exact term matches are the
          // strongest signal on this corpus, embeddings break ties.
          pool,
          orderByCosine(pool, queryVector, vectors.slice(1)),
        ];
        const cosineOrder = lists[2] as ChatRetrievalHit[];
        embRank = new Map<string, number>(
          cosineOrder.map((h, i) => [docKey(h), i + 1]),
        );
        const lexicalTop = pool[0]?.score ?? 0;
        if (
          VECTORIZE_ENABLED &&
          vectorize &&
          lexicalTop < WEAK_LEXICAL_TOP_SCORE
        ) {
          try {
            const res = await vectorize.query(queryVector, {
              topK: VECTORIZE_TOP_K,
              returnMetadata: "all",
            });
            const candidates = res.matches
              .map((m) => m.metadata)
              .filter(
                (md): md is { type: string; slug: string } =>
                  !!md &&
                  typeof md.type === "string" &&
                  typeof md.slug === "string",
              );
            const vecHits = findDocsBySlugs(candidates, message);
            if (vecHits.length > 0) lists.push(vecHits);
            logger.info("chat vectorize", {
              context: "chat-api",
              meta: { matches: res.count, triggeredByWeakLexical: lexicalTop },
            });
          } catch (error) {
            // Index leg is additive — cosine fusion still applies.
            logger.warn("Vectorize query failed, skipping index leg", {
              context: "chat-api",
              meta: {
                error: error instanceof Error ? error.message : String(error),
              },
            });
          }
        }
        const fused = fuseRanks(lists);
        const fusedKeys = new Set(fused.map(docKey));
        const usedVectorize = lists.length > 3;
        ranked = [
          ...fused,
          ...lexical.filter((h) => !fusedKeys.has(docKey(h))),
        ];
        logger.info("chat rerank", {
          context: "chat-api",
          meta: {
            model: EMBED_MODEL,
            pool: pool.length,
            vectorize: usedVectorize,
            lexicalTop,
          },
        });
      } catch (error) {
        // Semantic legs are enhancements — lexical order stands.
        logger.warn("Semantic rerank failed, using lexical order", {
          context: "chat-api",
          meta: { error: error instanceof Error ? error.message : String(error) },
        });
      }
    }
    // Relevance floor: exact matches need title-level evidence (10+),
    // unless the embedding model ranks them top-3 (semantic rescue for
    // slug-only topic matches and paraphrases). Weak single-content-word
    // hits become honest fallbacks. Fuzzy typo-rescues and Vectorize
    // rescues pass through on their own signal.
    const keep = (h: ChatRetrievalHit) =>
      h.origin !== "lexical" ||
      (h.score ?? 0) >= MIN_LEXICAL_SCORE ||
      (embRank?.get(docKey(h)) ?? 99) <= 3;
    ranked = ranked.filter(keep);

    try {
      context = buildContext(ranked);
    } catch (error) {
      logger.error("Chat retrieval failed", error, { context: "chat-api" });
    }

    if (ai) {
      if (signal.aborted) return clientGone();
      try {
        // Bounded context: only recent, truncated turns reach the model.
        const res = await streamFromWorkersAI(
          ai,
          message,
          trimHistoryForModel(history),
          context,
          signal,
        );
        schedule({ path: "workers-ai", model: CHAT_MODEL });
        return res;
      } catch (error) {
        logger.error("Workers AI chat failed, trying OpenAI", error, {
          context: "chat-api",
        });
      }
    }
    if (process.env.OPENAI_API_KEY) {
      if (signal.aborted) return clientGone();
      const res = await streamFromOpenAI(
        message,
        trimHistoryForModel(history),
        context,
        signal,
      );
      schedule({ path: "model", model: OPENAI_MODEL });
      return res;
    }
    const res = streamExtractiveFallback(message, context);
    schedule({ path: "fallback" });
    return res;
  } catch (error) {
    logger.error("Unexpected error in chat API", error, {
      context: "chat-api",
    });
    countError("e500");
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again later." },
      { status: 500, headers: NO_STORE },
    );
  }
}
