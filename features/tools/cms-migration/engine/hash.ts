export function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(
  value: Uint8Array | string,
): Promise<string> {
  const bytes =
    typeof value === "string" ? new TextEncoder().encode(value) : value.slice();
  const digest = await crypto.subtle.digest("SHA-256", bytes.buffer);
  return toHex(digest);
}
