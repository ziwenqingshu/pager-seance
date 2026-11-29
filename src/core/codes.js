/**
 * @typedef {Object} DictionaryEntry
 * @property {string}   code     - Numeric slang code, e.g. "520"
 * @property {string}   english  - English meaning, e.g. "I love you"
 * @property {string}   chinese  - Original Chinese text, e.g. "我爱你"
 * @property {string[]} keywords - Lower-cased English/pinyin trigger words or phrases
 */

/**
 * The full code dictionary, ordered longest-phrase-first so that multi-word
 * lookups are tried before single-word ones.
 *
 * Rules:
 *   - Multi-word keywords (e.g. "i love you") must come before their
 *     constituent single-word entries so the encoder prefers them.
 *   - Each entry appears exactly once (no duplicates).
 *   - keywords are always lower-cased.
 *
 * @type {ReadonlyArray<DictionaryEntry>}
 */
export const DICTIONARY = Object.freeze([
  // ── Multi-word phrase codes (should be tried first) ─────────────────────
  // NOTE: 5201314 is kept for decode-only (digit string lookup) but is NOT
  // listed as a natural-language keyword so the encoder never consumes
  // "i love you forever" as one token — it produces 520 + 1314 separately.
  {
    code: "5201314",
    english: "I love you forever",
    chinese: "我爱你一生一世",
    keywords: ["5201314"],
  },
  {
    code: "520",
    english: "I love you",
    chinese: "我爱你",
    keywords: [
      "i love you",
      "i luv you",
      "love you",
      "luv you",
      "love",
      "luv",
      "ai",
      "aini",
      "520",
    ],
  },
  {
    code: "1314",
    english: "forever",
    chinese: "一生一世",
    keywords: ["forever", "eternity", "eternal", "always and forever", "1314"],
  },
  // "call me back" variant of 995 — appears before the main 995 entry so the
  // encoder picks it up with the more accurate english label "call me back".
  {
    code: "995",
    english: "call me back",
    chinese: "快回电话",
    keywords: [
      "call me back",
      "call back",
      "please call",
      "pls call",
      "call me",
    ],
  },
  {
    code: "995",
    english: "save me / SOS",
    chinese: "救救我",
    keywords: [
      "save me",
      "help me",
      "save",
      "sos",
      "help",
      "rescue",
      "urgent",
      "emergency",
      "995",
    ],
  },
  {
    code: "7456",
    english: "I'm furious",
    chinese: "气死我了",
    keywords: [
      "i'm furious",
      "im furious",
      "so angry",
      "so mad",
      "i'm so mad",
      "im so mad",
      "furious",
      "angry",
      "mad",
      "rage",
      "pissed",
      "annoyed",
      "7456",
    ],
  },
  {
    code: "88",
    english: "bye",
    chinese: "拜拜",
    keywords: [
      "goodbye",
      "see you later",
      "see you",
      "talk later",
      "bye bye",
      "bye",
      "ciao",
      "bai",
      "88",
    ],
  },
  {
    code: "1573",
    english: "I miss you",
    chinese: "一往情深",
    keywords: ["i miss you", "miss you", "missing you", "miss", "missing", "1573"],
  },
  {
    code: "53770",
    english: "I miss you so much",
    chinese: "我想念你",
    keywords: [
      "i miss you so much",
      "miss you so much",
      "53770",
      "wu san qi qi ling",
      "wusanqiqiling",
    ],
  },
  {
    code: "51396",
    english: "I'm willing",
    chinese: "我愿意",
    keywords: ["i'm willing", "im willing", "i will", "i do", "willing", "accept", "51396"],
  },
  {
    code: "9494",
    english: "that's right",
    chinese: "就是就是",
    keywords: [
      "that's right",
      "thats right",
      "you're right",
      "youre right",
      "exactly right",
      "right",
      "correct",
      "exactly",
      "true",
      "agreed",
      "9494",
    ],
  },
  {
    code: "555",
    english: "crying",
    chinese: "呜呜呜",
    keywords: [
      "i'm crying",
      "im crying",
      "so sad",
      "cry",
      "crying",
      "sob",
      "tears",
      "sad",
      "weep",
      "555",
    ],
  },
  {
    code: "9999",
    english: "always",
    chinese: "久久久久",
    keywords: ["always", "forever always", "9999"],
  },
  {
    code: "584",
    english: "I miss you (phonetic)",
    chinese: "我发誓",
    keywords: ["i swear", "i promise", "promise", "swear", "584"],
  },
  {
    code: "770",
    english: "kiss",
    chinese: "亲亲",
    keywords: ["kiss", "kisses", "xoxo", "mwah", "770"],
  },
  {
    code: "1001314",
    english: "you are my only one forever",
    chinese: "你是我唯一一生一世",
    keywords: [
      "you are my only one forever",
      "my only one forever",
      "1001314",
    ],
  },
  {
    code: "100",
    english: "you are my only one",
    chinese: "你是我唯一",
    keywords: ["you are my only one", "my only one", "only one", "100"],
  },
  {
    code: "131",
    english: "I want to",
    chinese: "我想要",
    keywords: ["i want to", "i want", "want to", "131"],
  },
  {
    code: "0748",
    english: "you're a jerk",
    chinese: "你去死吧",
    keywords: [
      "you're a jerk",
      "youre a jerk",
      "get lost",
      "jerk",
      "0748",
    ],
  },
  {
    code: "246",
    english: "hungry",
    chinese: "饿死了",
    keywords: ["so hungry", "i'm hungry", "im hungry", "starving", "hungry", "246"],
  },
  {
    code: "687",
    english: "sorry to bother you",
    chinese: "对不起打扰了",
    keywords: ["sorry to bother", "sorry to bother you", "bother you", "687"],
  },
  {
    code: "630",
    english: "I'm sorry",
    chinese: "对不起",
    keywords: ["i'm sorry", "im sorry", "sorry", "apologize", "apologies", "630"],
  },
  {
    code: "233",
    english: "LOL",
    chinese: "笑死我了",
    keywords: ["lol", "haha", "hahaha", "laughing", "laugh", "so funny", "hilarious", "233"],
  },
  {
    code: "404",
    english: "not found / where are you",
    chinese: "找不到你",
    keywords: [
      "where are you",
      "can't find you",
      "not found",
      "where r u",
      "where u at",
      "404",
    ],
  },
  {
    code: "886",
    english: "bye bye take care",
    chinese: "拜拜了",
    keywords: ["bye bye take care", "take care bye", "farewell", "886"],
  },
  // ── Single-digit fallback codes (0–9) ───────────────────────────────────
  // These ensure every numeric fallback character (codePoint % 10) decodes
  // to at least one segment, satisfying the encode→decode round-trip property.
  {
    code: "0",
    english: "I",
    chinese: "我",
    keywords: ["myself"],
  },
  {
    code: "1",
    english: "want",
    chinese: "要",
    keywords: ["want", "yes", "yep", "ok", "okay", "sure"],
  },
  {
    code: "2",
    english: "you",
    chinese: "你",
    keywords: ["ur", "u"],
  },
  {
    code: "3",
    english: "three",
    chinese: "三",
    keywords: [],
  },
  {
    code: "4",
    english: "four",
    chinese: "四",
    keywords: [],
  },
  {
    code: "5",
    english: "five",
    chinese: "五",
    keywords: [],
  },
  {
    code: "6",
    english: "great",
    chinese: "溜",
    keywords: ["great", "smooth", "awesome", "cool", "nice", "good"],
  },
  {
    code: "7",
    english: "seven",
    chinese: "七",
    keywords: [],
  },
  {
    code: "8",
    english: "rich / prosperous",
    chinese: "发",
    keywords: ["rich", "prosper", "prosperous"],
  },
  {
    code: "9",
    english: "long-lasting",
    chinese: "久",
    keywords: ["long", "lasting", "long-lasting"],
  },
]);

/**
 * Find the best-matching dictionary entry for a text string.
 *
 * Strategy (priority order):
 *   1. Exact full-string match against any keyword.
 *   2. Any single whitespace-delimited word matches a keyword.
 *
 * Returns the first matching entry or undefined.
 *
 * @param {string} text
 * @returns {DictionaryEntry | undefined}
 */
export function findEntry(text) {
  const lower = text.toLowerCase().trim();
  if (!lower) return undefined;

  // 1. Exact full-string keyword match (handles multi-word phrases like "i love you")
  for (const entry of DICTIONARY) {
    if (entry.keywords.includes(lower)) {
      return entry;
    }
  }

  // 2. Single-word token match
  const tokens = lower.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    for (const entry of DICTIONARY) {
      if (entry.keywords.includes(token)) {
        return entry;
      }
    }
  }

  return undefined;
}

/**
 * Look up a single numeric code string.
 * Returns undefined when the code is not in the dictionary.
 *
 * @param {string} code
 * @returns {DictionaryEntry | undefined}
 */
export function lookupCode(code) {
  return DICTIONARY.find((entry) => entry.code === code);
}
