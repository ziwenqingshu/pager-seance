import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { encodeHash, decodeHash } from "../src/core/share.js";

describe("share.js — unit tests", () => {
  it('decodeHash("") returns null', () => {
    assert.equal(decodeHash(""), null);
  });

  it('decodeHash("!!!!") returns null', () => {
    assert.equal(decodeHash("!!!!"), null);
  });

  it("decodeHash returns null for valid base64url JSON missing required fields", () => {
    // Encode an object missing 'timestamp'
    const partial = { numericCode: "520", textLine: "hi" };
    const json = JSON.stringify(partial);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const hash = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    assert.equal(decodeHash(hash), null);
  });

  it("known message round-trips correctly", () => {
    const msg = {
      numericCode: "520 1314",
      textLine: "I love you forever",
      timestamp: "2026-10-31T22:00:00.000Z",
      source: "encoded",
    };
    const hash = encodeHash(msg);
    const decoded = decodeHash(hash);
    assert.ok(decoded !== null);
    assert.equal(decoded.numericCode, msg.numericCode);
    assert.equal(decoded.textLine, msg.textLine);
    assert.equal(decoded.timestamp, msg.timestamp);
  });

  it("encodeHash produces a non-empty string", () => {
    const hash = encodeHash({
      numericCode: "88",
      textLine: "bye",
      timestamp: new Date().toISOString(),
    });
    assert.ok(typeof hash === "string" && hash.length > 0);
  });
});

describe("share.js — Property 5: Share-link round-trip", () => {
  it("For any PagerMessage, decodeHash(encodeHash(msg)) round-trips", () => {
    fc.assert(
      fc.property(
        fc.record({
          numericCode: fc.stringMatching(/^[0-9 *#]{1,30}$/),
          textLine: fc.string({ maxLength: 20 }),
          timestamp: fc.constant(new Date().toISOString()),
          source: fc.constantFrom("encoded", "shared", "decoded"),
        }),
        (msg) => {
          const rt = decodeHash(encodeHash(msg));
          return (
            rt !== null &&
            rt.numericCode === msg.numericCode &&
            rt.textLine === msg.textLine &&
            rt.timestamp === msg.timestamp
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe("share.js — Property 6: Hash URL-safety", () => {
  it("For any PagerMessage, encodeHash(msg) matches /^[A-Za-z0-9\\-_]*$/", () => {
    fc.assert(
      fc.property(
        fc.record({
          numericCode: fc.string(),
          textLine: fc.string(),
          timestamp: fc.string(),
        }),
        (msg) => /^[A-Za-z0-9\-_]*$/.test(encodeHash(msg))
      ),
      { numRuns: 100 }
    );
  });
});
