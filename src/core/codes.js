/**
 * @typedef {Object} DictionaryEntry
 * @property {string}   code     - Numeric slang code, e.g. "520"
 * @property {string}   english  - English meaning, e.g. "I love you"
 * @property {string}   chinese  - Original Chinese text, e.g. "我爱你"
 * @property {string[]} keywords - Lower-cased English/pinyin trigger words
 */

/**
 * The full code dictionary as a frozen array.
 * @type {ReadonlyArray<DictionaryEntry>}
 */
export const DICTIONARY = Object.freeze([
  {
    code: "520",
    english: "I love you",
    chinese: "我爱你",
    keywords: ["love", "i love you", "luv", "ai", "aini", "520"],
  },
  {
    code: "1314",
    english: "forever",
    chinese: "一生一世",
    keywords: ["forever", "eternity", "eternal", "1314"],
  },
  {
    code: "995",
    english: "save me / SOS",
    chinese: "救救我",
    keywords: ["save", "sos", "help", "rescue", "995"],
  },
  {
    code: "7456",
    english: "I'm furious",
    chinese: "气死我了",
    keywords: ["furious", "angry", "mad", "rage", "pissed", "annoyed", "7456"],
  },
  {
    code: "88",
    english: "bye",
    chinese: "拜拜",
    keywords: ["bye", "goodbye", "ciao", "see you", "bai", "88"],
  },
  {
    code: "1573",
    english: "I miss you",
    chinese: "一往情深",
    keywords: ["miss", "i miss you", "missing", "1573"],
  },
  {
    code: "9999",
    english: "always",
    chinese: "久久久久",
    keywords: ["always", "9999"],
  },
  {
    code: "0",
    english: "I",
    chinese: "我",
    keywords: ["i", "me", "myself"],
  },
  {
    code: "1",
    english: "want / yes",
    chinese: "要",
    keywords: ["want", "yes", "yep", "ok", "okay", "sure"],
  },
  {
    code: "2",
    english: "you",
    chinese: "你",
    keywords: ["you", "ur", "u"],
  },
  {
    code: "3",
    english: "three",
    chinese: "三",
    keywords: ["3"],
  },
  {
    code: "4",
    english: "four",
    chinese: "四",
    keywords: ["4"],
  },
  {
    code: "5",
    english: "five",
    chinese: "五",
    keywords: ["5"],
  },
  {
    code: "7",
    english: "seven",
    chinese: "七",
    keywords: ["7"],
  },
  {
    code: "8",
    english: "eight",
    chinese: "八",
    keywords: ["8"],
  },
  {
    code: "9",
    english: "nine",
    chinese: "九",
    keywords: ["9"],
  },
  {
    code: "9494",
    english: "that's right",
    chinese: "就是就是",
    keywords: ["right", "correct", "exactly", "yes", "true", "agreed", "9494"],
  },
  {
    code: "555",
    english: "crying",
    chinese: "呜呜呜",
    keywords: ["cry", "crying", "sob", "tears", "sad", "weep", "555"],
  },
  {
    code: "53770",
    english: "I miss you (phonetic)",
    chinese: "我想念你",
    keywords: ["53770", "wu san qi qi ling", "wusanqiqiling"],
  },
  {
    code: "1",
    english: "want / yes",
    chinese: "要",
    keywords: ["want", "yes", "yep", "ok", "okay", "sure"],
  },
  {
    code: "51396",
    english: "I'm willing",
    chinese: "我愿意",
    keywords: ["willing", "i'm willing", "i will", "accept", "51396"],
  },
  {
    code: "6",
    english: "smooth / great",
    chinese: "溜",
    keywords: ["great", "smooth", "awesome", "cool", "nice", "good", "6"],
  },
]);

/**
 * Find the first entry whose keywords include any token from the input text.
 * Returns undefined when no match is found.
 *
 * @param {string} text
 * @returns {DictionaryEntry | undefined}
 */
export function findEntry(text) {
  const lower = text.toLowerCase().trim();
  // First check for exact full-string keyword match
  for (const entry of DICTIONARY) {
    if (entry.keywords.includes(lower)) {
      return entry;
    }
  }
  // Then check if any single word token matches a keyword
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
