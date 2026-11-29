import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { encode } from "../src/core/encoder.js";
import { DICTIONARY } from "../src/core/codes.js";

describe("encoder.js — unit tests", () => {
  it('encode("I love you").numericCode contains "520"', () => {
    const { numericCode } = encode("I love you");
    assert.ok(numericCode.includes("520"), `Expected "520" in "${numericCode}"`);
  });

  it('encode("bye").numericCode contains "88"', () => {
    const { numericCode } = encode("bye");
    assert.ok(numericCode.includes("88"), `Expected "88" in "${numericCode}"`);
  });

  it('encode("xyz").numericCode matches /^[0-9 *#]+$/', () => {
    const { numericCode } = encode("xyz");
    assert.match(numericCode, /^[0-9 *#]+$/);
  });

  it('encode("any input").textLine.length <= 20', () => {
    const { textLine } = encode("any input");
    assert.ok(textLine.length <= 20, `textLine length ${textLine.length} > 20`);
  });

  it("encode preserves dictionary code for each matched keyword", () => {
    const { numericCode } = encode("love");
    assert.ok(numericCode.includes("520"));
  });

  it("encode handles empty-ish input gracefully", () => {
    const result = encode(" ");
    assert.ok(typeof result.numericCode === "string");
    assert.ok(typeof result.textLine === "string");
  });

  // ── Multi-word phrase matching ───────────────────────────────────────────

  it('encode("I love you") produces code 520, not 0+something+2', () => {
    const { numericCode } = encode("I love you");
    // The whole phrase should match as one unit → single code "520"
    assert.equal(numericCode.trim(), "520", `Expected "520" but got "${numericCode}"`);
  });

  it('encode("forever") produces code 1314', () => {
    const { numericCode } = encode("forever");
    assert.ok(numericCode.includes("1314"), `Expected "1314" in "${numericCode}"`);
  });

  it('encode("I love you forever") produces 5201314 or 520 1314', () => {
    const { numericCode } = encode("I love you forever");
    // Should produce the combined 5201314 code (phrase matches first)
    // or at minimum both 520 and 1314 are present
    const noSpaces = numericCode.replace(/\s+/g, "");
    assert.ok(
      noSpaces === "5201314" || (numericCode.includes("520") && numericCode.includes("1314")),
      `Expected 5201314 or 520+1314 but got "${numericCode}"`
    );
  });

  it('encode("call me back") produces code 995', () => {
    const { numericCode } = encode("call me back");
    assert.ok(numericCode.includes("995"), `Expected "995" in "${numericCode}"`);
  });

  it('encode("save me") produces code 995', () => {
    const { numericCode } = encode("save me");
    assert.ok(numericCode.includes("995"), `Expected "995" in "${numericCode}"`);
  });

  it('encode("miss you") produces code 1573', () => {
    const { numericCode } = encode("miss you");
    assert.ok(numericCode.includes("1573"), `Expected "1573" in "${numericCode}"`);
  });

  // ── Operator-style text line ─────────────────────────────────────────────

  it('encode("I love you").textLine is uppercase', () => {
    const { textLine } = encode("I love you");
    assert.equal(textLine, textLine.toUpperCase(), `textLine should be uppercase: "${textLine}"`);
  });

  it('encode("bye").textLine is uppercase', () => {
    const { textLine } = encode("bye");
    assert.equal(textLine, textLine.toUpperCase(), `textLine should be uppercase: "${textLine}"`);
  });

  it('encode("call me back").textLine reads like an operator message', () => {
    const { textLine } = encode("call me back");
    // Should produce something like "SAVE ME / SOS" or similar operator text
    assert.equal(textLine, textLine.toUpperCase());
    assert.ok(textLine.length > 0);
    assert.ok(textLine.length <= 20);
  });

  it("textLine is never broken by stopword splitting (I love you → one operator line)", () => {
    const { textLine } = encode("I love you");
    // Should not contain "I" as a separate word or "YOU" as a separate leftover fragment
    // The whole phrase is matched as one unit so the textLine is a clean meaning
    assert.ok(!textLine.includes("I I"), `textLine should not repeat "I": "${textLine}"`);
    assert.ok(!textLine.includes("YOU YOU"), `textLine should not repeat "YOU": "${textLine}"`);
  });
});

describe("encoder.js — Property 1: Encoder character constraint", () => {
  it("For any non-empty string, numericCode matches /^[0-9 *#]+$/", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (input) => {
        const { numericCode } = encode(input);
        return /^[0-9 *#]+$/.test(numericCode);
      }),
      { numRuns: 200 }
    );
  });
});

describe("encoder.js — Property 2: Pager_Text_Line length bound", () => {
  it("For any non-empty string, textLine.length <= 20", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (input) => {
        const { textLine } = encode(input);
        return textLine.length <= 20;
      }),
      { numRuns: 200 }
    );
  });
});

describe("encoder.js — Property 3: textLine is always uppercase", () => {
  it("For any non-empty string, textLine equals textLine.toUpperCase()", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (input) => {
        const { textLine } = encode(input);
        return textLine === textLine.toUpperCase();
      }),
      { numRuns: 200 }
    );
  });
});

describe("encoder.js — Property 4: Dictionary code lookup completeness", () => {
  it("For every DICTIONARY entry with keywords, encode(keywords[0]) includes entry.code", () => {
    // Entries with empty keywords[] are pure numeric codes (e.g. digit placeholders)
    // that are not reachable from natural language input — skip them.
    const encodableEntries = DICTIONARY.filter((e) => e.keywords.length > 0);
    fc.assert(
      fc.property(fc.constantFrom(...encodableEntries), (entry) => {
        const { numericCode } = encode(entry.keywords[0]);
        return numericCode.includes(entry.code);
      }),
      { numRuns: 200 }
    );
  });
});

describe("encoder.js — Property 5: Multi-word phrase produces single code segment", () => {
  it('encode("I love you") numericCode is exactly "520" (no extra segments)', () => {
    // This is a regression test against stopword splitting
    const phrases = [
      { input: "I love you", code: "520" },
      { input: "save me", code: "995" },
      { input: "call me back", code: "995" },
      { input: "miss you", code: "1573" },
      { input: "see you", code: "88" },
    ];
    for (const { input, code } of phrases) {
      const { numericCode } = encode(input);
      assert.ok(
        numericCode.includes(code),
        `encode("${input}") should include "${code}", got "${numericCode}"`
      );
      // The code should appear as a whole token, not split across other codes
      const parts = numericCode.split(/\s+/);
      assert.ok(
        parts.some((p) => p === code),
        `"${code}" should be a whole segment in "${numericCode}"`
      );
    }
  });
});
