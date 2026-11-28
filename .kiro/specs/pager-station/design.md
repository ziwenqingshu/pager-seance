# Design Document

## Overview

Pager Séance is a fully client-side browser app that recreates the 1990s Chinese paging station (寻呼台 / BP机) ritual. A user types a modern message, a "ghost operator" compresses it into numeric pager slang codes, and the result arrives on a retro LCD display with a synthesized beep. Users can also decode raw digit strings, browse a haunted local inbox, and share messages via URL hash.

The app is a static site: no server, no bundler, no build step, and no external network calls at runtime. It runs by opening `index.html` in a browser and deploys to GitHub Pages from the repository root or `/docs`. All module imports use browser-native ES modules (`type="module"`).

**Key design decisions:**

- **Pure-core / DOM-at-the-edges architecture**: every piece of logic that touches data (encoding, decoding, hashing, inbox management) lives in `src/core/` as pure functions with no DOM access. This makes all business logic unit-testable in Node without a browser.
- **Fast-check for property tests**: the steering rules mandate `node --test` with `fast-check`. Four round-trip and invariant properties are verifiable purely in Node against the core modules.
- **Progressive enhancement**: Web Audio API and Vibration API are accessed only after availability checks; the app degrades gracefully to silence / no vibration.
- **localStorage with in-memory fallback**: inbox state is persisted to `localStorage` when available; a silent in-memory fallback ensures the app never crashes in sandboxed environments.

---

## Architecture

```mermaid
graph TD
    index["index.html<br/>(app shell, type=module)"]
    main["src/main.js<br/>(bootstrap & wiring)"]

    subgraph core ["src/core/ — pure functions, zero DOM"]
        codes["codes.js<br/>Code_Dictionary"]
        encoder["encoder.js<br/>encode()"]
        decoder["decoder.js<br/>decode()"]
        share["share.js<br/>encodeHash() / decodeHash()"]
    end

    subgraph ui ["src/ui/ — DOM components"]
        pager["pager.js<br/>Pager_Display"]
        station["station.js<br/>Station_UI"]
        inbox["inbox.js<br/>Inbox_UI"]
        audio["audio.js<br/>Audio_Engine"]
    end

    styles["styles/<br/>LCD theme, haunted effects"]

    index --> main
    main --> station
    main --> pager
    main --> inbox
    main --> audio
    main --> share
    station --> encoder
    station --> codes
    pager --> audio
    inbox --> share
    encoder --> codes
    decoder --> codes
```

**Data flow for "call the station":**

1. `Station_UI` captures user input and calls `encode(input)` from `encoder.js`.
2. The returned `{ numericCode, textLine }` is wrapped into a `PagerMessage` by `main.js`.
3. `main.js` passes the message to `Pager_Display.deliver(msg)`, `Inbox_UI.prepend(msg)`, and `Share_Codec.encodeHash(msg)` (written to `location.hash`).
4. `Pager_Display` triggers `Audio_Engine.beep()` and the Vibration API.

**Data flow for "share link":**

1. On page load `main.js` checks `location.hash`.
2. If non-empty, it calls `decodeHash(hash)`. On success, the resulting `PagerMessage` is delivered to `Pager_Display` and prepended to `Inbox_UI`.
3. On failure (malformed hash), `main.js` silently ignores the hash and shows the default empty state.

---

## Components and Interfaces

All public functions carry JSDoc annotations in the source. The canonical signatures are defined here.

### `src/core/codes.js` — Code_Dictionary

```js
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
export const DICTIONARY;

/**
 * Find the first entry whose keywords include any token from the input text.
 * Returns undefined when no match is found.
 * @param {string} text
 * @returns {DictionaryEntry | undefined}
 */
export function findEntry(text);

/**
 * Look up a single numeric code string.
 * Returns undefined when the code is not in the dictionary.
 * @param {string} code
 * @returns {DictionaryEntry | undefined}
 */
export function lookupCode(code);
```

The dictionary covers at minimum: `520` (I love you), `1314` (forever), `995` (save me / SOS), `7456` (I'm furious), `88` (bye), `5201314` (I'll love you forever), `1573` (I miss you), `9999` (always), `2` (you), `0` (I), `9494` (that's right), `555` (crying), `53770` (I miss you, phonetic), `1` (want / yes), `51396` (I'm willing), `6` (smooth/great).

### `src/core/encoder.js` — Encoder

```js
/**
 * Encode a user message into a numeric pager code and a short text line.
 *
 * Pure function: no side effects, no DOM access.
 * The returned numericCode contains only the characters [0-9 *#].
 * The returned textLine contains at most 20 characters.
 *
 * Encoding strategy:
 *   1. Tokenise input into words/phrases.
 *   2. For each token, attempt a dictionary lookup via findEntry().
 *      Matched tokens contribute their numeric slang code.
 *   3. Remaining unmatched tokens are encoded as a numeric representation:
 *      each character's Unicode code point modulo 10 becomes a digit.
 *   4. Codes are joined with a single space separator.
 *   5. textLine is built from matched English meanings (truncated to 20 chars)
 *      or, failing any match, from the first 20 chars of the original input.
 *
 * @param {string} input - Non-empty Unicode string
 * @returns {{ numericCode: string, textLine: string }}
 */
export function encode(input);
```

**Encoding algorithm detail:**

```
tokenise(input)        → string[]
for each token:
  entry = findEntry(token)
  if entry:   parts.push(entry.code)
  else:       parts.push(numericFallback(token))

numericCode = parts.join(' ')
textLine    = buildTextLine(matchedEntries, input)   // ≤ 20 chars

numericFallback(token):
  for each char c in token:
    digit = c.codePointAt(0) % 10
  return digits joined as string
```

This guarantees the character constraint: dictionary codes contain only digits; the fallback maps every code point to a single digit.

### `src/core/decoder.js` — Decoder

```js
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
 * Decode a numeric pager code string into human-readable segments.
 *
 * Pure function: no side effects, no DOM access.
 *
 * Parsing strategy:
 *   1. Validate: reject strings containing characters outside [0-9 *# ].
 *      Throw a TypeError with a descriptive message on invalid input.
 *   2. Split on whitespace to get tokens.
 *   3. For each token, attempt greedy longest-match against DICTIONARY codes.
 *      (Try longest prefix first; if no match, advance one character.)
 *   4. Collect matched entries into segments; unmatched remainder into unrecognised.
 *
 * @param {string} numericCode
 * @returns {DecodeResult}
 * @throws {TypeError} when numericCode contains invalid characters
 */
export function decode(numericCode);
```

**Greedy longest-match detail:** given a token like `5201314`, the decoder first tests `5201314` as a whole, then `520131`, `52013`, `5201`, `520` (match → "I love you"), then continues on the remainder `1314` (match → "forever"). This ensures `5201314` decodes to two segments rather than falling through entirely.

### `src/core/share.js` — Share_Codec

```js
/**
 * @typedef {Object} PagerMessage
 * @property {string} numericCode - Numeric_Code string
 * @property {string} textLine    - Pager text line (≤ 20 chars)
 * @property {string} timestamp   - ISO 8601 date string
 * @property {string} [source]    - Optional label ("encoded" | "shared" | "decoded")
 */

/**
 * Encode a PagerMessage into a URL-safe hash string.
 *
 * Implementation:
 *   1. Serialise the message as JSON.
 *   2. Encode the UTF-8 bytes of the JSON using base64url
 *      (RFC 4648 §5: alphabet A–Z a–z 0–9 - _; no padding or + /).
 *   3. Return the base64url string; it matches /^[A-Za-z0-9\-_]*$/.
 *
 * @param {PagerMessage} message
 * @returns {string} URL-safe hash string
 */
export function encodeHash(message);

/**
 * Decode a hash string back to a PagerMessage.
 * Returns null for any malformed, corrupted, or structurally invalid input
 * rather than throwing.
 *
 * @param {string} hash
 * @returns {PagerMessage | null}
 */
export function decodeHash(hash);
```

**Base64url implementation note:** `btoa`/`atob` are available in all modern browsers and in Node ≥ 16. The implementation converts a Unicode string to UTF-8 bytes via `TextEncoder`, encodes those bytes with `btoa`, then replaces `+` → `-`, `/` → `_`, and strips `=` padding. Decoding reverses the process, wrapping all steps in a try/catch to return `null` on any error.

### `src/ui/pager.js` — Pager_Display

```js
/**
 * Initialise the Pager_Display component.
 * Binds to the existing DOM elements produced by index.html.
 *
 * @param {Object} deps
 * @param {AudioEngine} deps.audio - Audio_Engine instance
 * @returns {PagerDisplay}
 */
export function createPagerDisplay(deps);

/**
 * @typedef {Object} PagerDisplay
 * @property {function(PagerMessage): void} deliver
 *   Render a message, animate backlight, trigger beep and vibration.
 * @property {function(): void} clear
 *   Reset the display to its idle state.
 */
```

`deliver(msg)` performs:
1. Update `#pager-code` text content with `msg.numericCode`.
2. Update `#pager-text` text content with `msg.textLine`.
3. Update `#pager-arialive` (the `aria-live="polite"` region) with `msg.textLine`.
4. Add CSS class `pager--active` (triggers backlight glow animation, min 1 s).
5. Call `deps.audio.beep()`.
6. If `navigator.vibrate` is defined, call `navigator.vibrate([200, 100, 200])`.

### `src/ui/station.js` — Station_UI

```js
/**
 * Initialise the Station_UI component.
 *
 * @param {Object} deps
 * @param {function(string): { numericCode: string, textLine: string }} deps.encode
 * @param {function(PagerMessage): void} deps.onMessage
 *   Callback invoked with the resulting PagerMessage after a successful encode.
 * @returns {StationUI}
 */
export function createStationUI(deps);

/**
 * @typedef {Object} StationUI
 * @property {function(): void} focus  - Move keyboard focus to the input field.
 * @property {function(): void} reset  - Clear the input field.
 */
```

The form submission handler:
1. Reads the input value; trims whitespace.
2. If empty, sets an inline validation message on `#station-error` and returns.
3. Calls `deps.encode(value)`.
4. Wraps the result into a `PagerMessage` with `timestamp = new Date().toISOString()` and `source = "encoded"`.
5. Calls `deps.onMessage(msg)`.
6. Clears the input and returns focus to it.

### `src/ui/inbox.js` — Inbox_UI

```js
/**
 * Initialise the Inbox_UI component.
 *
 * @param {Object} [opts]
 * @param {string} [opts.storageKey="pager-seance-inbox"] - localStorage key
 * @param {number} [opts.maxMessages=50]
 * @returns {InboxUI}
 */
export function createInboxUI(opts);

/**
 * @typedef {Object} InboxUI
 * @property {function(PagerMessage): void} prepend
 *   Add a message to the top of the inbox, persist, and re-render.
 * @property {function(): void} clear
 *   Remove all messages from the inbox and localStorage.
 * @property {function(): PagerMessage[]} getAll
 *   Return a copy of the current in-memory inbox array.
 */
```

On initialisation, `createInboxUI` tries `localStorage.getItem(storageKey)`; on any error it sets an internal `_storageAvailable = false` flag and displays a non-blocking notice via `#inbox-notice`. The in-memory array is used in both paths.

`prepend(msg)` inserts at index 0, trims to `maxMessages`, persists (if available), and calls `_render()`.

`_render()` builds list items with:
- `data-timestamp` attribute for the fade calculation.
- Relative timestamp text ("just now", "2 hours ago", "3 days ago") computed via `_relativeTime(msg.timestamp)`.
- CSS custom property `--opacity` set to `computeFade(ageHours)` (see LCD_Fade Algorithm below).
- `tabindex="0"` and `role="listitem"` for keyboard reachability.
- `aria-label` combining textLine, numericCode, and relative timestamp.

### `src/ui/audio.js` — Audio_Engine

```js
/**
 * Create an Audio_Engine instance.
 * If the Web Audio API is unavailable, all methods are no-ops.
 *
 * @returns {AudioEngine}
 */
export function createAudioEngine();

/**
 * @typedef {Object} AudioEngine
 * @property {function(): void} beep  - Synthesize and play one pager beep.
 */
```

See Audio Synthesis Spec below for oscillator parameters.

### `src/main.js` — Bootstrap

```js
/**
 * Entry point. Called once on DOMContentLoaded.
 * Wires all components together and handles the share-link flow.
 */
export function init();
```

Bootstrap sequence:

```
1. createAudioEngine()
2. createPagerDisplay({ audio })
3. createInboxUI()
4. createStationUI({ encode, onMessage: handleMessage })
5. if location.hash:
      msg = decodeHash(location.hash.slice(1))
      if msg: handleMessage(msg, source="shared")
6. document.getElementById('copy-link').addEventListener(...)

handleMessage(msg):
  pagerDisplay.deliver(msg)
  inboxUI.prepend(msg)
  location.hash = encodeHash(msg)
```

---

## Data Models

### PagerMessage

```ts
interface PagerMessage {
  numericCode: string;   // matches /^[0-9 *#]+$/
  textLine:    string;   // length ≤ 20
  timestamp:   string;   // ISO 8601, e.g. "2026-10-31T22:00:00.000Z"
  source?:     "encoded" | "shared" | "decoded";
}
```

### Inbox localStorage Schema

Key: `"pager-seance-inbox"` (configurable via `createInboxUI` option).

Value: JSON-serialised `PagerMessage[]` array, newest first.

```json
[
  {
    "numericCode": "520 1314",
    "textLine": "I love you forever",
    "timestamp": "2026-10-31T22:00:00.000Z",
    "source": "encoded"
  }
]
```

Maximum 50 entries; older entries are dropped when the array exceeds the cap.

### URL Hash Format

The hash portion of the URL (excluding the leading `#`) contains a base64url-encoded JSON representation of the full `PagerMessage` object. Example:

```
#eyJudW1lcmljQ29kZSI6IjUyMCAxMzE0IiwidGV4dExpbmUiOiJJIGxvdmUgeW91IGZvcmV2ZXIiLCJ0aW1lc3RhbXAiOiIyMDI2LTEwLTMxVDIyOjAwOjAwLjAwMFoifQ
```

The hash string matches `/^[A-Za-z0-9\-_]*$/` (base64url without padding). The `%` character is not needed because base64url avoids all URL-unsafe characters.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Encoder character constraint

*For any* non-empty Unicode string, `encode(input).numericCode` must contain only the characters `0–9`, space, `*`, and `#`.

**Validates: Requirements 1.2**

---

### Property 2: Pager_Text_Line length bound

*For any* non-empty Unicode string, `encode(input).textLine` must have a length of at most 20 characters.

**Validates: Requirements 1.3**

---

### Property 3: Encode–decode round-trip

*For any* non-empty Unicode string `x`, `decode(encode(x).numericCode).segments` must contain at least one recognised segment (i.e. `segments.length >= 1`).

**Validates: Requirements 1.8, 3.7**

---

### Property 4: Dictionary code lookup completeness

*For any* entry in `DICTIONARY`, calling `encode` on the entry's keyword must produce a `numericCode` that contains the entry's code as a substring.

**Validates: Requirements 1.4**

---

### Property 5: Share-link round-trip

*For any* `PagerMessage` with arbitrary Unicode text in `textLine` and `numericCode`, `decodeHash(encodeHash(msg))` must return a `PagerMessage` whose `numericCode`, `textLine`, and `timestamp` are strictly equal to the original.

**Validates: Requirements 5.5**

---

### Property 6: Hash URL-safety

*For any* `PagerMessage`, `encodeHash(msg)` must return a string matching `/^[A-Za-z0-9\-_]*$/`.

**Validates: Requirements 5.7**

---

### Property 7: Inbox size invariant

*For any* sequence of N `PagerMessage` additions (N > 50), the resulting inbox must contain at most 50 messages.

**Validates: Requirements 4.3**

---

### Property 8: LCD fade opacity range

*For any* age in hours (a non-negative number), `computeFade(ageHours)` must return a value in the closed interval `[0.2, 1.0]`.

**Validates: Requirements 4.4, 4.5**

---

## LCD_Fade Algorithm

The fade function maps message age to CSS opacity. It is a pure function in `src/ui/inbox.js` (exported for testability).

```js
/**
 * Compute the CSS opacity for an inbox message given its age.
 *
 * @param {number} ageHours - Age of the message in hours (>= 0)
 * @returns {number} Opacity in [0.2, 1.0]
 */
export function computeFade(ageHours) {
  const FADE_START_H = 24;      // hours before fading begins
  const FADE_END_H   = 7 * 24; // 168 hours: minimum opacity reached
  const OPACITY_MAX  = 1.0;
  const OPACITY_MIN  = 0.2;

  if (ageHours <= FADE_START_H) return OPACITY_MAX;
  if (ageHours >= FADE_END_H)   return OPACITY_MIN;

  const t = (ageHours - FADE_START_H) / (FADE_END_H - FADE_START_H); // 0..1
  return OPACITY_MAX - t * (OPACITY_MAX - OPACITY_MIN);
  // linear: 1.0 at 24 h, 0.2 at 168 h
}
```

The CSS sets `opacity: var(--opacity)` on each inbox entry. `_render()` recalculates and applies `--opacity` on every render pass. For the "ghost" indicator at ≥ 7 days, the item receives an additional `inbox-entry--ghost` CSS class.

---

## Audio Synthesis Spec

The pager beep mimics the dual-tone alert of a 1990s pocket pager. All timing is scheduled via `AudioContext.currentTime` to avoid audible pops.

```
Oscillator type : square
Frequency       : 880 Hz  (pager-style high beep)
GainNode        : envelope shapes the attack and release

Envelope:
  t = context.currentTime
  gain.setValueAtTime(0,    t)
  gain.linearRampToValueAtTime(0.4, t + 0.01)   // 10 ms attack
  gain.setValueAtTime(0.4,  t + 0.15)            // 150 ms sustain
  gain.linearRampToValueAtTime(0,   t + 0.20)   // 50 ms release

Total duration  : 200 ms
Oscillator stops at t + 0.25 (25 ms after gain reaches 0, avoids click)
```

A second oscillator burst follows after a 100 ms gap (pager double-beep pattern matching the vibration pattern `[200, 100, 200]`):

```
Second beep:
  t2 = t + 0.30
  (identical envelope applied at t2)
  Oscillator stops at t2 + 0.25
```

Implementation in `createAudioEngine().beep()`:

```js
beep() {
  if (!ctx) return;  // graceful no-op if Web Audio unavailable
  _playTone(ctx.currentTime);
  _playTone(ctx.currentTime + 0.30);
}
```

`AudioContext` is created lazily on the first `beep()` call (required by browsers that need a user gesture before creating audio contexts; the first beep is always triggered by a user action).

---

## Error Handling

| Condition | Location | Behaviour |
|-----------|----------|-----------|
| Web Audio API unavailable (`typeof AudioContext === 'undefined'`) | `createAudioEngine()` | Returns an engine whose `beep()` is a no-op. No error thrown. |
| `AudioContext` creation throws | `createAudioEngine()` | Catch; set internal `ctx = null`; `beep()` becomes a no-op. |
| Vibration API unavailable (`!navigator.vibrate`) | `Pager_Display.deliver()` | Skip vibration call. Guard: `if (navigator.vibrate) navigator.vibrate(...)` |
| `localStorage` unavailable or throws on get/set | `createInboxUI()` | Catch; set `_storageAvailable = false`; operate in memory; display `#inbox-notice` once. |
| URL hash malformed or base64url decoding fails | `decodeHash()` | Catch all errors; return `null`. Caller (`main.js`) ignores `null` and shows default empty state. |
| URL hash structurally valid JSON but missing required fields | `decodeHash()` | Validate `numericCode`, `textLine`, `timestamp` fields; return `null` if any are missing or wrong type. |
| Empty encoder input | `Station_UI` form handler | Do not call `encode()`; set `#station-error` text; keep focus on input. |
| Decoder receives invalid characters | `decode()` | Throw `TypeError` with message: `"Invalid characters in numeric code: use only 0-9, space, * and #"`. Caller (`App` decode mode) catches and displays the error text. |
| Clipboard API unavailable | Copy-link handler in `main.js` | Fall back to `window.prompt()` with the URL pre-selected, or display the URL in a modal. |

---

## Testing Strategy

The test suite lives in `test/` and uses `node --test` with `fast-check` for property-based tests and Node's built-in assert module for unit tests.

### Unit tests (`test/*.test.js`)

Unit tests cover specific examples and edge cases:

- `codes.test.js` — `findEntry` returns expected entries for known keywords; `lookupCode` returns undefined for unknown codes.
- `encoder.test.js` — known message "I love you" produces `numericCode` containing `"520"`; unknown input produces only valid characters; empty string not passed to encoder (guarded by Station_UI).
- `decoder.test.js` — `"5201314"` decodes to two segments ("I love you", "forever"); `"999"` returns empty segments with `unrecognised: ["999"]`; invalid characters throw `TypeError`.
- `share.test.js` — `decodeHash("")` returns `null`; `decodeHash("!!!!")` returns `null`; known encoded hash round-trips correctly.
- `inbox.test.js` — `computeFade(0)` returns `1.0`; `computeFade(96)` returns `0.6`; `computeFade(200)` returns `0.2`.

### Property tests (`test/*.test.js` — same files, PBT sections)

Each property test runs a minimum of 100 iterations (fast-check default is 100; set `numRuns: 100` explicitly).

```
// Feature: pager-station, Property 1: Encoder character constraint
fc.assert(fc.property(
  fc.string({ minLength: 1 }),
  (input) => /^[0-9 *#]+$/.test(encode(input).numericCode)
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 2: Pager_Text_Line length bound
fc.assert(fc.property(
  fc.string({ minLength: 1 }),
  (input) => encode(input).textLine.length <= 20
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 3: Encode–decode round-trip
fc.assert(fc.property(
  fc.string({ minLength: 1 }),
  (input) => decode(encode(input).numericCode).segments.length >= 1
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 4: Dictionary code lookup completeness
fc.assert(fc.property(
  fc.constantFrom(...DICTIONARY),
  (entry) => encode(entry.keywords[0]).numericCode.includes(entry.code)
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 5: Share-link round-trip
fc.assert(fc.property(
  fc.record({
    numericCode: fc.stringMatching(/^[0-9 *#]{1,30}$/),
    textLine:    fc.string({ maxLength: 20 }),
    timestamp:   fc.constant(new Date().toISOString()),
    source:      fc.constantFrom("encoded", "shared", "decoded"),
  }),
  (msg) => {
    const rt = decodeHash(encodeHash(msg));
    return rt !== null
      && rt.numericCode === msg.numericCode
      && rt.textLine    === msg.textLine
      && rt.timestamp   === msg.timestamp;
  }
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 6: Hash URL-safety
fc.assert(fc.property(
  fc.record({ numericCode: fc.string(), textLine: fc.string(), timestamp: fc.string() }),
  (msg) => /^[A-Za-z0-9\-_]*$/.test(encodeHash(msg))
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 7: Inbox size invariant
fc.assert(fc.property(
  fc.array(fc.record({ numericCode: fc.constant("520"), textLine: fc.constant("hi"), timestamp: fc.constant("2026-01-01T00:00:00Z") }), { minLength: 51, maxLength: 200 }),
  (messages) => {
    const inbox = createInboxUI();
    messages.forEach(m => inbox.prepend(m));
    return inbox.getAll().length <= 50;
  }
), { numRuns: 100 });
```

```
// Feature: pager-station, Property 8: LCD fade opacity range
fc.assert(fc.property(
  fc.float({ min: 0, max: 10000, noNaN: true }),
  (ageHours) => {
    const opacity = computeFade(ageHours);
    return opacity >= 0.2 && opacity <= 1.0;
  }
), { numRuns: 100 });
```

### Accessibility testing

Accessibility criteria (aria-live regions, keyboard flow) are verified manually and with example tests that check for the presence of `aria-live` attributes and `tabindex` on key elements.
