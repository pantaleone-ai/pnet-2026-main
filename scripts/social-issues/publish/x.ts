import { createHmac, randomBytes } from "node:crypto";

export interface XCredentials {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessTokenSecret: string;
}

export interface XPostResult {
  postId: string;
  permalink: string;
  mediaId: string;
}

const UPLOAD_URL = "https://upload.twitter.com/1.1/media/upload.json";
const TWEETS_URL = "https://api.x.com/2/tweets";

function percentEncode(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function oauth1Authorization(
  method: string,
  url: string,
  creds: XCredentials,
  opts: { nonce?: string; timestamp?: string; extraParams?: Record<string, string> } = {},
): string {
  const nonce = opts.nonce ?? randomBytes(16).toString("hex");
  const timestamp = opts.timestamp ?? String(Math.floor(Date.now() / 1000));
  const oauth: Record<string, string> = {
    oauth_consumer_key: creds.apiKey,
    oauth_nonce: nonce,
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: timestamp,
    oauth_token: creds.accessToken,
    oauth_version: "1.0",
  };
  const parsed = new URL(url);
  const params: Array<[string, string]> = [
    ...Object.entries({ ...opts.extraParams, ...oauth }),
    ...parsed.searchParams.entries(),
  ].map(([k, v]) => [percentEncode(k), percentEncode(v)]);
  params.sort(([ak, av], [bk, bv]) => (ak === bk ? (av < bv ? -1 : av > bv ? 1 : 0) : ak < bk ? -1 : 1));
  const parameterString = params.map(([k, v]) => `${k}=${v}`).join("&");
  const baseUrl = `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  const signatureBase = [
    method.toUpperCase(),
    percentEncode(baseUrl),
    percentEncode(parameterString),
  ].join("&");
  const signingKey = `${percentEncode(creds.apiSecret)}&${percentEncode(creds.accessTokenSecret)}`;
  const signature = createHmac("sha1", signingKey).update(signatureBase).digest("base64");
  const headerParams: Record<string, string> = { ...oauth, oauth_signature: signature };
  return (
    "OAuth " +
    Object.keys(headerParams)
      .sort()
      .map((key) => `${percentEncode(key)}="${percentEncode(headerParams[key]!)}"`)
      .join(", ")
  );
}

export function xCredentialsFromEnv(env: NodeJS.ProcessEnv = process.env): XCredentials | null {
  const apiKey = env.X_API_KEY;
  const apiSecret = env.X_API_SECRET;
  const accessToken = env.X_ACCESS_TOKEN;
  const accessTokenSecret = env.X_ACCESS_TOKEN_SECRET;
  if (!apiKey || !apiSecret || !accessToken || !accessTokenSecret) return null;
  return { apiKey, apiSecret, accessToken, accessTokenSecret };
}

async function fetchImage(imageUrl: string, fetchImpl: typeof fetch): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  const res = await fetchImpl(imageUrl, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`X image download failed (${res.status}): ${imageUrl}`);
  const type = res.headers.get("content-type") ?? "image/png";
  if (!type.startsWith("image/")) throw new Error(`X image is not an image: ${type}`);
  return { bytes: await res.arrayBuffer(), contentType: type };
}

async function uploadMedia(
  imageUrl: string,
  creds: XCredentials,
  fetchImpl: typeof fetch,
): Promise<string> {
  const image = await fetchImage(imageUrl, fetchImpl);
  const form = new FormData();
  form.append("media", new Blob([image.bytes], { type: image.contentType }), "social-card.png");
  form.append("media_category", "tweet_image");
  const res = await fetchImpl(UPLOAD_URL, {
    method: "POST",
    headers: { Authorization: oauth1Authorization("POST", UPLOAD_URL, creds) },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`X media upload failed (${res.status}): ${text.slice(0, 300)}`);
  let parsed: { media_id_string?: string; media_id?: number };
  try {
    parsed = JSON.parse(text) as typeof parsed;
  } catch {
    throw new Error("X media upload returned invalid JSON");
  }
  const mediaId = parsed.media_id_string ?? (parsed.media_id ? String(parsed.media_id) : "");
  if (!mediaId) throw new Error("X media upload returned no media id");
  return mediaId;
}

export async function publishXPost(input: {
  text: string;
  imageUrl: string;
  creds: XCredentials;
  fetchImpl?: typeof fetch;
}): Promise<XPostResult> {
  if (!input.text.trim()) throw new Error("X post text is empty");
  const fetchImpl = input.fetchImpl ?? fetch;
  const mediaId = await uploadMedia(input.imageUrl, input.creds, fetchImpl);
  const body = JSON.stringify({
    text: input.text,
    media: { media_ids: [mediaId] },
  });
  const res = await fetchImpl(TWEETS_URL, {
    method: "POST",
    headers: {
      Authorization: oauth1Authorization("POST", TWEETS_URL, input.creds),
      "Content-Type": "application/json",
    },
    body,
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`X post failed (${res.status}): ${text.slice(0, 300)}`);
  let parsed: { data?: { id?: string } };
  try {
    parsed = JSON.parse(text) as typeof parsed;
  } catch {
    throw new Error("X post returned invalid JSON");
  }
  const postId = parsed.data?.id;
  if (!postId) throw new Error("X post returned no post id");
  return {
    postId,
    permalink: `https://x.com/i/web/status/${postId}`,
    mediaId,
  };
}
