export interface LinkedInCredentials {
  accessToken: string;
  personUrn: string;
}

export interface LinkedInPostResult {
  postId: string;
  permalink: string;
  imageUrn: string;
}

const API = "https://api.linkedin.com";
const DEFAULT_VERSION = "202601";

export function linkedInCredentialsFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): LinkedInCredentials | null {
  const accessToken = env.LINKEDIN_ACCESS_TOKEN;
  const personUrn = env.LINKEDIN_PERSON_URN;
  if (!accessToken || !personUrn) return null;
  return { accessToken, personUrn };
}

function headers(token: string, version: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "LinkedIn-Version": version,
    "X-Restli-Protocol-Version": "2.0.0",
  };
}

async function readJson<T>(res: Response, label: string): Promise<T> {
  const text = await res.text();
  if (!res.ok) throw new Error(`${label} failed (${res.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`${label} returned invalid JSON`);
  }
}

export async function publishLinkedInPost(input: {
  text: string;
  imageUrl: string;
  creds: LinkedInCredentials;
  version?: string;
  fetchImpl?: typeof fetch;
}): Promise<LinkedInPostResult> {
  if (!input.text.trim()) throw new Error("LinkedIn commentary is empty");
  if (input.text.length > 3000) throw new Error("LinkedIn commentary exceeds 3000 characters");
  const fetchImpl = input.fetchImpl ?? fetch;
  const version = input.version ?? process.env.LINKEDIN_API_VERSION ?? DEFAULT_VERSION;

  const image = await fetchImpl(input.imageUrl, {
    signal: AbortSignal.timeout(20_000),
  });
  if (!image.ok) throw new Error(`LinkedIn image download failed (${image.status})`);
  const imageType = image.headers.get("content-type") ?? "image/png";
  if (!imageType.startsWith("image/")) throw new Error(`LinkedIn image is not an image: ${imageType}`);
  const imageBytes = await image.arrayBuffer();

  const initRes = await fetchImpl(`${API}/rest/images?action=initializeUpload`, {
    method: "POST",
    headers: headers(input.creds.accessToken, version),
    body: JSON.stringify({
      initializeUploadRequest: { owner: input.creds.personUrn },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const init = await readJson<{
    value?: { uploadUrl?: string; image?: string };
  }>(initRes, "LinkedIn image initialize");
  const uploadUrl = init.value?.uploadUrl;
  const imageUrn = init.value?.image;
  if (!uploadUrl || !imageUrn) throw new Error("LinkedIn image initialize returned no upload URL or image URN");

  const uploadRes = await fetchImpl(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${input.creds.accessToken}`,
      "Content-Type": imageType,
    },
    body: imageBytes,
    signal: AbortSignal.timeout(30_000),
  });
  if (!uploadRes.ok) {
    const text = await uploadRes.text();
    throw new Error(`LinkedIn image upload failed (${uploadRes.status}): ${text.slice(0, 300)}`);
  }

  const postRes = await fetchImpl(`${API}/rest/posts`, {
    method: "POST",
    headers: headers(input.creds.accessToken, version),
    body: JSON.stringify({
      author: input.creds.personUrn,
      commentary: input.text,
      visibility: "PUBLIC",
      distribution: {
        feedDistribution: "MAIN_FEED",
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      content: {
        media: { id: imageUrn, title: "Pantaleone.net editorial card" },
      },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!postRes.ok) {
    const text = await postRes.text();
    throw new Error(`LinkedIn post failed (${postRes.status}): ${text.slice(0, 300)}`);
  }
  let postId = postRes.headers.get("x-restli-id") ?? "";
  if (!postId) {
    const text = await postRes.text();
    if (text) {
      try {
        const parsed = JSON.parse(text) as { id?: string };
        postId = parsed.id ?? "";
      } catch {
        // A successful post without an id is not proof.
      }
    }
  }
  if (!postId) throw new Error("LinkedIn post returned no post id");
  return {
    postId,
    permalink: `https://www.linkedin.com/feed/update/${postId}/`,
    imageUrn,
  };
}
