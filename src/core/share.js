/**
 * @typedef {Object} PagerMessage
 * @property {string} numericCode - Numeric code string matching /^[0-9 *#]+$/
 * @property {string} textLine    - Pager text line (≤ 20 chars)
 * @property {string} timestamp   - ISO 8601 date string
 * @property {string} [source]    - Optional label ("encoded" | "shared" | "decoded")
 */

/**
 * Encode a PagerMessage into a URL-safe base64url hash string.
 *
 * Implementation:
 *   1. Serialise the message as JSON.
 *   2. Encode the UTF-8 bytes using base64url
 *      (RFC 4648 §5: replace + → -, / → _, strip = padding).
 *   3. Return the base64url string; it matches /^[A-Za-z0-9\-_]*$/.
 *
 * @param {PagerMessage} message
 * @returns {string} URL-safe hash string
 */
export function encodeHash(message) {
  const json = JSON.stringify(message);
  const bytes = new TextEncoder().encode(json);
  // Convert Uint8Array to binary string for btoa
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  const base64 = btoa(binary);
  // Convert to base64url: replace + with -, / with _, strip = padding
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Decode a hash string back to a PagerMessage.
 * Returns null for any malformed, corrupted, or structurally invalid input.
 *
 * @param {string} hash
 * @returns {PagerMessage | null}
 */
export function decodeHash(hash) {
  if (!hash || typeof hash !== "string") return null;
  try {
    // Reverse base64url substitutions and restore padding
    let base64 = hash.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    if (pad === 2) base64 += "==";
    else if (pad === 3) base64 += "=";
    else if (pad === 1) return null; // invalid base64 length

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const obj = JSON.parse(json);

    // Validate required fields
    if (
      typeof obj.numericCode !== "string" ||
      typeof obj.textLine !== "string" ||
      typeof obj.timestamp !== "string"
    ) {
      return null;
    }

    return obj;
  } catch {
    return null;
  }
}
