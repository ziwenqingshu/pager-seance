import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { computeFade, createInboxUI } from "../src/ui/inbox.js";

describe("inbox.js — computeFade unit tests", () => {
  it("computeFade(0) returns 1.0", () => {
    assert.equal(computeFade(0), 1.0);
  });

  it("computeFade(24) returns 1.0", () => {
    assert.equal(computeFade(24), 1.0);
  });

  it("computeFade(96) returns approximately 0.6", () => {
    const opacity = computeFade(96);
    // 96 hours: t = (96 - 24) / (168 - 24) = 72/144 = 0.5
    // opacity = 1.0 - 0.5 * (1.0 - 0.2) = 1.0 - 0.4 = 0.6
    assert.ok(
      Math.abs(opacity - 0.6) < 0.0001,
      `Expected ~0.6, got ${opacity}`
    );
  });

  it("computeFade(168) returns 0.2", () => {
    assert.equal(computeFade(168), 0.2);
  });

  it("computeFade(10000) returns 0.2", () => {
    assert.equal(computeFade(10000), 0.2);
  });
});

describe("inbox.js — createInboxUI unit tests", () => {
  it("createInboxUI().getAll() returns [] initially", () => {
    const inbox = createInboxUI();
    assert.deepEqual(inbox.getAll(), []);
  });

  it("after prepend, the first item in getAll() is the most recent message", () => {
    const inbox = createInboxUI();
    const msg1 = { numericCode: "520", textLine: "hi", timestamp: "2026-01-01T00:00:00Z" };
    const msg2 = { numericCode: "88", textLine: "bye", timestamp: "2026-01-02T00:00:00Z" };
    inbox.prepend(msg1);
    inbox.prepend(msg2);
    const all = inbox.getAll();
    assert.equal(all[0].numericCode, "88");
    assert.equal(all[1].numericCode, "520");
  });

  it("clear() empties the inbox", () => {
    const inbox = createInboxUI();
    inbox.prepend({ numericCode: "520", textLine: "hi", timestamp: "2026-01-01T00:00:00Z" });
    inbox.clear();
    assert.deepEqual(inbox.getAll(), []);
  });

  it("getAll() returns a copy, not the internal array", () => {
    const inbox = createInboxUI();
    inbox.prepend({ numericCode: "520", textLine: "hi", timestamp: "2026-01-01T00:00:00Z" });
    const copy = inbox.getAll();
    copy.push({ numericCode: "88", textLine: "bye", timestamp: "2026-01-02T00:00:00Z" });
    assert.equal(inbox.getAll().length, 1);
  });
});

describe("inbox.js — Property 7: Inbox size invariant", () => {
  it("After prepending N > 50 messages, getAll().length <= 50", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            numericCode: fc.constant("520"),
            textLine: fc.constant("hi"),
            timestamp: fc.constant("2026-01-01T00:00:00Z"),
          }),
          { minLength: 51, maxLength: 200 }
        ),
        (messages) => {
          const inbox = createInboxUI();
          for (const m of messages) inbox.prepend(m);
          return inbox.getAll().length <= 50;
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe("inbox.js — Property 8: LCD fade opacity range", () => {
  it("For any non-negative ageHours, computeFade is in [0.2, 1.0]", () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 10000, noNaN: true }),
        (ageHours) => {
          const opacity = computeFade(ageHours);
          return opacity >= 0.2 && opacity <= 1.0;
        }
      ),
      { numRuns: 100 }
    );
  });
});
