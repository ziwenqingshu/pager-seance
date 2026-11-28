import { findEntry } from "./codes.js";

/**
 * Map a single token to digits using codePointAt(n) % 10 for each character.
 *
 * @param {string} token
 * @returns {string}
 */
function numericFallback(token) {
  const digits = [];
  for (const char of token) {
    digits.push(char.codePointAt(0) % 10);
  }
  return digits.join("");
}

/**
 * Encode a user message into a numeric pager code and a short text line.
 *
 * Pure function: no side effects, no DOM access.
 * The returned numericCode contains only the characters [0-9 *#].
 * The returned textLine contains at most 20 characters.
 *
 * Encoding strategy:
 *   1. Tokenise input into words/phrases.
 *   2. For each token, attempt a dictionary lookup via findEntry().
 *      Matched tokens contribute their numeric slang code.
 *   3. Remaining unmatched tokens are encoded as a numeric representation:
 *      each character's Unicode code point modulo 10 becomes a digit.
 *   4. Codes are joined with a single space separator.
 *   5. textLine is built from matched English meanings (truncated to 20 chars)
 *      or, failing any match, from the first 20 chars of the original input.
 *
 * @param {string} input - Non-empty Unicode string
 * @returns {{ numericCode: string, textLine: string }}
 */
export function encode(input) {
  const tokens = input.trim().split(/\s+/).filter(Boolean);

  // If no tokens (e.g. whitespace-only input), encode the raw string character by character
  if (tokens.length === 0) {
    const fallback = numericFallback(input) || "0";
    return { numericCode: fallback, textLine: input.slice(0, 20) };
  }

  const parts = [];
  const matchedMeanings = [];

  for (const token of tokens) {
    const entry = findEntry(token);
    if (entry) {
      parts.push(entry.code);
      matchedMeanings.push(entry.english);
    } else {
      parts.push(numericFallback(token));
    }
  }

  // numericFallback on a space produces a digit, but joining parts ensures digits only
  // If a fallback part is empty (shouldn't happen), replace with "0"
  const numericParts = parts.map((p) => p || "0");
  const numericCode = numericParts.join(" ");

  let textLine;
  if (matchedMeanings.length > 0) {
    textLine = matchedMeanings.join(" ").slice(0, 20);
  } else {
    textLine = input.slice(0, 20);
  }

  return { numericCode, textLine };
}
