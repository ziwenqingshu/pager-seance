import { DICTIONARY } from "./codes.js";

/**
 * Map a string to digits using codePointAt(n) % 10 for each character.
 * Punctuation is stripped first so "word," falls back cleanly.
 *
 * @param {string} token
 * @returns {string}
 */
function numericFallback(token) {
  const stripped = token.replace(/^[^a-zA-Z0-9\u4e00-\u9fff]+|[^a-zA-Z0-9\u4e00-\u9fff]+$/g, "") || token;
  const digits = [];
  for (const char of stripped) {
    digits.push(char.codePointAt(0) % 10);
  }
  return digits.join("");
}

/**
 * Build all keyword phrases sorted by word-count descending so that longer
 * phrases are tried first during greedy phrase matching.
 *
 * Returns an array of { phrase, entry } objects.
 *
 * @returns {{ phrase: string, entry: import('./codes.js').DictionaryEntry }[]}
 */
function buildPhraseIndex() {
  const rows = [];
  for (const entry of DICTIONARY) {
    for (const kw of entry.keywords) {
      // Only include keywords that look like natural language (not pure digit codes)
      if (!/^[0-9]+$/.test(kw)) {
        rows.push({ phrase: kw, entry });
      }
    }
  }
  // Sort by descending word count, then descending character length for stability
  rows.sort((a, b) => {
    const aw = a.phrase.split(/\s+/).length;
    const bw = b.phrase.split(/\s+/).length;
    if (bw !== aw) return bw - aw;
    return b.phrase.length - a.phrase.length;
  });
  return rows;
}

const PHRASE_INDEX = buildPhraseIndex();

/**
 * Strip leading and trailing punctuation from a word token so that
 * "forever," and "forever!" both normalise to "forever".
 *
 * Only strips characters that are not alphanumeric; leaves internal
 * punctuation intact so hyphenated words are preserved.
 *
 * @param {string} token
 * @returns {string}
 */
function stripPunct(token) {
  return token.replace(/^[^a-zA-Z0-9\u4e00-\u9fff]+|[^a-zA-Z0-9\u4e00-\u9fff]+$/g, "");
}

/**
 * Greedy multi-word phrase matching over a token array.
 *
 * Starting at `startIdx`, tries to match the longest phrase whose words align
 * with consecutive tokens (case-insensitive, punctuation-stripped). Returns
 * the matched entry and the number of tokens consumed, or null if no match.
 *
 * @param {string[]} tokens
 * @param {number}   startIdx
 * @returns {{ entry: import('./codes.js').DictionaryEntry, consumed: number } | null}
 */
function matchPhrase(tokens, startIdx) {
  const remaining = tokens.slice(startIdx);
  for (const { phrase, entry } of PHRASE_INDEX) {
    const phraseTokens = phrase.split(/\s+/);
    if (phraseTokens.length > remaining.length) continue;
    const matches = phraseTokens.every(
      (pt, i) => pt === stripPunct(remaining[i]).toLowerCase()
    );
    if (matches) {
      return { entry, consumed: phraseTokens.length };
    }
  }
  return null;
}

/**
 * Build an operator-style pager text line from a list of segment meanings.
 *
 * Rules:
 *   - Join matched meanings with a single space.
 *   - Uppercase the whole string (authentic pager operator style).
 *   - Truncate to 20 characters at a word boundary where possible,
 *     hard-cut otherwise.
 *
 * @param {string[]} meanings - English meanings of matched segments
 * @param {string}   rawInput - Original user input (fallback when no matches)
 * @returns {string}
 */
function buildTextLine(meanings, rawInput) {
  let text;
  if (meanings.length > 0) {
    text = meanings.join(" ").toUpperCase();
  } else {
    // No dictionary match — use the raw input, uppercased
    text = rawInput.toUpperCase();
  }

  if (text.length <= 20) return text;

  // Try to cut at a word boundary within the 20-char limit
  const cut = text.slice(0, 20);
  const lastSpace = cut.lastIndexOf(" ");
  return lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
}

/**
 * Encode a user message into a numeric pager code and a short operator-style text line.
 *
 * Pure function: no side effects, no DOM access.
 * The returned `numericCode` contains only the characters [0-9 *#].
 * The returned `textLine` is at most 20 characters, uppercase, pager-operator style.
 *
 * Encoding strategy:
 *   1. Tokenise input into words.
 *   2. At each position, attempt greedy longest-phrase match against the
 *      dictionary keyword phrases (multi-word phrases tried before single words).
 *      This prevents stopword splitting artefacts like "I … you … I" when the
 *      input is "I love you".
 *   3. Remaining unmatched tokens use a numeric fallback: each character's
 *      Unicode code point modulo 10 becomes a digit.
 *   4. Code segments are joined with single spaces.
 *   5. textLine is built from matched English meanings, uppercased and
 *      truncated to 20 characters at a word boundary.
 *
 * @param {string} input - Non-empty Unicode string
 * @returns {{ numericCode: string, textLine: string }}
 */
export function encode(input) {
  const trimmed = input.trim();
  const tokens = trimmed.split(/\s+/).filter(Boolean);

  // Whitespace-only or empty input
  if (tokens.length === 0) {
    const fallback = numericFallback(input) || "0";
    return { numericCode: fallback, textLine: input.slice(0, 20).toUpperCase() };
  }

  const codeParts = [];
  const meanings = [];
  let i = 0;

  while (i < tokens.length) {
    const match = matchPhrase(tokens, i);
    if (match) {
      codeParts.push(match.entry.code);
      meanings.push(match.entry.english);
      i += match.consumed;
    } else {
      // No dictionary match — numeric fallback for this single token
      codeParts.push(numericFallback(tokens[i]));
      i++;
    }
  }

  const numericCode = codeParts.map((p) => p || "0").join(" ");
  const textLine = buildTextLine(meanings, trimmed);

  return { numericCode, textLine };
}
