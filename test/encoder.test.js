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
    // Single space — after trim and split this may produce no tokens
    // Should still produce a valid (possibly empty) result
    const result = encode(" ");
    assert.ok(typeof result.numericCode === "string");
    assert.ok(typeof result.textLine === "string");
  });
});

describe("encoder.js — Property 1: Encoder character constraint", () => {
  it("For any non-empty string, numericCode matches /^[0-9 *#]+$/", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (input) => {
        const { numericCode } = encode(input);
        return /^[0-9 *#]+$/.test(numericCode);
      }),
      { numRuns: 100 }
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
      { numRuns: 100 }
    );
  });
});

describe("encoder.js — Property 4: Dictionary code lookup completeness", () => {
  it("For every DICTIONARY entry, encode(keywords[0]) includes entry.code", () => {
    fc.assert(
      fc.property(fc.constantFrom(...DICTIONARY), (entry) => {
        const { numericCode } = encode(entry.keywords[0]);
        return numericCode.includes(entry.code);
      }),
      { numRuns: 100 }
    );
  });
});
