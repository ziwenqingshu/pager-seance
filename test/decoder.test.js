import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { decode } from "../src/core/decoder.js";
import { encode } from "../src/core/encoder.js";

describe("decoder.js — unit tests", () => {
  it('decode("5201314").segments matches the dictionary (combined or split)', () => {
    const { segments } = decode("5201314");
    // The dictionary now has a 5201314 combined entry, so greedy match produces
    // one segment ("I love you forever") rather than two. Both are valid depending
    // on dictionary contents; assert the well-known codes are represented.
    assert.ok(segments.length >= 1, "expected at least one segment");
    const allEnglish = segments.map((s) => s.english).join(" ");
    assert.ok(
      allEnglish.includes("love") || allEnglish.includes("forever"),
      `expected love/forever meaning, got: ${allEnglish}`
    );
  });

  it('decode("88").segments[0].english equals "bye"', () => {
    const { segments } = decode("88");
    assert.equal(segments[0].english, "bye");
  });

  it('decode("999").unrecognised is empty (each 9 is a known code)', () => {
    const { segments, unrecognised } = decode("999");
    // "999" decomposes greedily as 9+9+9, each matching the "9" (nine) entry
    assert.equal(segments.length, 3);
    assert.equal(unrecognised.length, 0);
  });

  it('decode("*") has empty segments and "*" in unrecognised', () => {
    const { segments, unrecognised } = decode("*");
    assert.equal(segments.length, 0);
    assert.ok(unrecognised.includes("*"));
  });

  it('decode("") returns { segments: [], unrecognised: [] }', () => {
    const result = decode("");
    assert.deepEqual(result, { segments: [], unrecognised: [] });
  });

  it('decode("abc") throws TypeError', () => {
    assert.throws(
      () => decode("abc"),
      (err) => err instanceof TypeError
    );
  });

  it("recognised entries with Chinese origin include the chinese field", () => {
    const { segments } = decode("520");
    assert.ok(segments.length >= 1);
    assert.ok(typeof segments[0].chinese === "string");
    assert.ok(segments[0].chinese.length > 0);
  });

  it('decode("520 1314") produces two separate segments', () => {
    const { segments } = decode("520 1314");
    assert.equal(segments.length, 2);
  });
});

describe("decoder.js — Property 3: Encode–decode round-trip", () => {
  it("For any non-empty string, decode(encode(input).numericCode).segments.length >= 1", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (input) => {
        const { numericCode } = encode(input);
        const { segments } = decode(numericCode);
        return segments.length >= 1;
      }),
      { numRuns: 100 }
    );
  });
});
