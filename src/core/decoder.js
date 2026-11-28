import { lookupCode, DICTIONARY } from "./codes.js";

/**
 * @typedef {Object} DecodedSegment
 * @property {string}  code     - The matched numeric code string
 * @property {string}  english  - English meaning
 * @property {string}  [chinese]- Chinese text, present for Chinese-origin codes
 */

/**
 * @typedef {Object} DecodeResult
 * @property {DecodedSegment[]} segments     - Recognised code segments
 * @property {string[]}         unrecognised - Tokens not found in the dictionary
 */

/**
 * Attempt greedy longest-match parsing on a single token string.
 * Returns an array of DecodedSegment for all matched prefixes and collects
 * unmatched characters into the unrecognised array.
 *
 * @param {string} token
 * @param {DecodedSegment[]} segments
 * @param {string[]} unrecognised
 */
function parseToken(token, segments, unrecognised) {
  let remaining = token;
  while (remaining.length > 0) {
    let matched = false;
    // Try longest prefix first
    for (let len = remaining.length; len >= 1; len--) {
      const prefix = remaining.slice(0, len);
      const entry = lookupCode(prefix);
      if (entry) {
        const segment = { code: entry.code, english: entry.english };
        if (entry.chinese) {
          segment.chinese = entry.chinese;
        }
        segments.push(segment);
        remaining = remaining.slice(len);
        matched = true;
        break;
      }
    }
    if (!matched) {
      // No match for any prefix starting at this position — advance one char
      unrecognised.push(remaining[0]);
      remaining = remaining.slice(1);
    }
  }
}

/**
 * Decode a numeric pager code string into human-readable segments.
 *
 * Pure function: no side effects, no DOM access.
 *
 * Parsing strategy:
 *   1. Validate: reject strings containing characters outside [0-9 *# ].
 *      Throw a TypeError with a descriptive message on invalid input.
 *   2. Split on whitespace to get tokens.
 *   3. For each token, attempt greedy longest-match against DICTIONARY codes.
 *   4. Collect matched entries into segments; unmatched remainder into unrecognised.
 *
 * @param {string} numericCode
 * @returns {DecodeResult}
 * @throws {TypeError} when numericCode contains invalid characters
 */
export function decode(numericCode) {
  if (numericCode === "" || numericCode == null) {
    return { segments: [], unrecognised: [] };
  }

  if (/[^0-9 *#]/.test(numericCode)) {
    throw new TypeError(
      "Invalid characters in numeric code: use only 0-9, space, * and #"
    );
  }

  const tokens = numericCode.split(/\s+/).filter(Boolean);
  const segments = [];
  const unrecognised = [];

  for (const token of tokens) {
    parseToken(token, segments, unrecognised);
  }

  return { segments, unrecognised };
}
