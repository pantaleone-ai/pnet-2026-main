import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { chatbots } from "@/drizzle/schema";
import { getDb } from "@/lib/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const pingSchema = z.object({
  publicId: z.string().trim().min(1).max(128),
  host: z.string().trim().max(253).optional(),
});

/**
 * Install-verification handshake: the embed loader phones home on first
 * open. Rate-limited per publicId + IP (abuse-safe), updates the bot's
 * last_seen_at so the dashboard can confirm the installation. Never
 * requires auth — the loader calls it from visitor browsers.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON." },
      { status: 400, headers: NO_STORE },
    );
  }
  const parsed = pingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "publicId is required." },
      { status: 400, headers: NO_STORE },
    );
  }

  const { env } = await getCloudflareContext({ async: true });
  const e = env as {
    CHAT_DB?: unknown;
    CHAT_PLATFORM?: {
      get(key: string): Promise<string | null>;
      put(
        key: string,
        value: string,
        options?: { expirationTtl?: number },
      ): Promise<void>;
    };
  };
  const db = getDb(e.CHAT_DB);

  // Best-effort abuse cap: 10 pings/min per bot+IP. Fail open.
  try {
    if (e.CHAT_PLATFORM) {
      const ip =
        request.headers.get("cf-connecting-ip") ||
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown";
      const key = `embed-ping:${parsed.data.publicId}:${ip}`;
      const raw = await e.CHAT_PLATFORM.get(key).catch(() => null);
      const count = raw ? Number.parseInt(raw, 10) || 0 : 0;
      if (count >= 10) {
        return NextResponse.json({ ok: true }, { headers: NO_STORE });
      }
      await e.CHAT_PLATFORM.put(key, String(count + 1), {
        expirationTtl: 60,
      }).catch(() => undefined);
    }
  } catch {
    // Fail open: handshake must never break the widget.
  }

  try {
    await db
      .update(chatbots)
      .set({ lastSeenAt: new Date() })
      .where(eq(chatbots.publicId, parsed.data.publicId));
  } catch (err) {
    logger.warn("Embed ping update failed", {
      context: "embed",
      meta: { error: err instanceof Error ? err.message : String(err) },
    });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
