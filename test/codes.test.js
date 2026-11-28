import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findEntry, lookupCode } from "../src/core/codes.js";

describe("codes.js — findEntry", () => {
  it('findEntry("love") returns the 520 entry', () => {
    const entry = findEntry("love");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "520");
  });

  it('findEntry("bye") returns the 88 entry', () => {
    const entry = findEntry("bye");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "88");
  });

  it('findEntry("zzz-unknown") returns undefined', () => {
    const entry = findEntry("zzz-unknown");
    assert.equal(entry, undefined);
  });

  it('findEntry("I love you") returns the 520 entry', () => {
    const entry = findEntry("I love you");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "520");
  });

  it('findEntry("save me") returns the 995 entry', () => {
    const entry = findEntry("save me");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "995");
  });

  it('findEntry("cry") returns the 555 entry', () => {
    const entry = findEntry("cry");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "555");
  });
});

describe("codes.js — lookupCode", () => {
  it('lookupCode("1314") returns the correct entry', () => {
    const entry = lookupCode("1314");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.code, "1314");
    assert.equal(entry.english, "forever");
  });

  it('lookupCode("520") returns the I love you entry', () => {
    const entry = lookupCode("520");
    assert.ok(entry, "expected an entry");
    assert.equal(entry.english, "I love you");
  });

  it('lookupCode("0000") returns undefined', () => {
    assert.equal(lookupCode("0000"), undefined);
  });

  it('lookupCode("") returns undefined', () => {
    assert.equal(lookupCode(""), undefined);
  });
});
