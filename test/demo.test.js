import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEMO_MESSAGES, validateDemoMessages } from "../src/core/demo.js";

describe("demo.js — unit tests", () => {
  it("DEMO_MESSAGES is a non-empty array", () => {
    assert.ok(Array.isArray(DEMO_MESSAGES));
    assert.ok(DEMO_MESSAGES.length > 0);
  });

  it("each DEMO_MESSAGES entry has 'english' and 'text' string properties", () => {
    for (const msg of DEMO_MESSAGES) {
      assert.strictEqual(typeof msg.english, "string");
      assert.strictEqual(typeof msg.text, "string");
      assert.ok(msg.english.length > 0);
      assert.ok(msg.text.length > 0);
    }
  });

  it("validateDemoMessages returns true for a valid list", () => {
    assert.strictEqual(validateDemoMessages(), true);
  });

  it("DEMO_MESSAGES has at least 3 messages for a meaningful demo", () => {
    assert.ok(DEMO_MESSAGES.length >= 3);
  });

  it("each DEMO_MESSAGES entry text is non-empty", () => {
    for (const msg of DEMO_MESSAGES) {
      assert.ok(msg.text.trim().length > 0);
    }
  });

  it("each DEMO_MESSAGES entry english description is non-empty", () => {
    for (const msg of DEMO_MESSAGES) {
      assert.ok(msg.english.trim().length > 0);
    }
  });
});
