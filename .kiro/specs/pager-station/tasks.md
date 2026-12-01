# Implementation Plan: Pager Séance

## Overview

Build the Pager Séance app as a static vanilla-JS ES module site with no bundler. The plan moves from project scaffold through pure-core logic (with property tests), to DOM UI components, to main.js wiring, and finishes with polish and accessibility. Each phase builds exclusively on what the previous phases have already created.

## Tasks

- [x] 1. Scaffold project structure and package setup
  - Create the top-level directory layout: `src/core/`, `src/ui/`, `styles/`, `test/`
  - Create a minimal `package.json` with `"type": "module"`, a `"test"` script that runs `node --test`, and `fast-check` as a dev dependency
  - Create stub ES module files (empty named-export placeholders) for every module listed in the structure rule: `src/core/codes.js`, `src/core/encoder.js`, `src/core/decoder.js`, `src/core/share.js`, `src/ui/pager.js`, `src/ui/station.js`, `src/ui/inbox.js`, `src/ui/audio.js`, `src/main.js`
  - Create stub test files: `test/codes.test.js`, `test/encoder.test.js`, `test/decoder.test.js`, `test/share.test.js`, `test/inbox.test.js`
  - Create a bare-bones `index.html` app shell with `<script type="module" src="src/main.js"></script>` and placeholder `<div>` landmarks for each UI region
  - Create `styles/main.css` with a single `:root` block that defines LCD colour variables (`--lcd-green`, `--lcd-dark`, `--lcd-glow`)
  - _Requirements: 1.7, 2.5, 2.6_

- [x] 2. Implement the Code Dictionary (`src/core/codes.js`)
  - Define the `DictionaryEntry` JSDoc typedef (`code`, `english`, `chinese`, `keywords`)
  - Write the frozen `DICTIONARY` array covering all 16 required codes: `520`, `1314`, `995`, `7456`, `88`, `5201314`, `1573`, `9999`, `2`, `0`, `9494`, `555`, `53770`, `1`, `51396`, `6`
  - Implement and export `findEntry(text)` — tokenise the text, check each token against every entry's `keywords` array (case-insensitive), return the first match or `undefined`
  - Implement and export `lookupCode(code)` — exact match against `entry.code`, return the entry or `undefined`
  - _Requirements: 1.4, 3.2, 3.3_

  - [x]* 2.1 Write unit tests for `codes.js`
    - Test that `findEntry("love")` returns the `520` entry
    - Test that `findEntry("bye")` returns the `88` entry
    - Test that `findEntry("zzz-unknown")` returns `undefined`
    - Test that `lookupCode("1314")` returns the correct entry
    - Test that `lookupCode("0000")` returns `undefined`
    - _Requirements: 1.4, 3.2, 3.3_

- [x] 3. Implement the Encoder (`src/core/encoder.js`)
  - Import `findEntry` from `codes.js`
  - Implement `numericFallback(token)` — for each character, compute `codePointAt(0) % 10` and join the digits into a string
  - Implement `encode(input)` following the design algorithm: tokenise input, attempt `findEntry` per token, apply `numericFallback` for unmatched tokens, join parts with single spaces for `numericCode`, build `textLine` from matched English meanings (or first 20 chars of input), truncate `textLine` to 20 chars
  - Export `encode` with JSDoc
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.7_

  - [x]* 3.1 Write unit tests for `encoder.js`
    - Test that `encode("I love you").numericCode` contains `"520"`
    - Test that `encode("bye").numericCode` contains `"88"`
    - Test that `encode("xyz").numericCode` matches `/^[0-9 *#]+$/`
    - Test that `encode("any input").textLine.length <= 20`
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

  - [x]* 3.2 Write property test — Property 1: Encoder character constraint
    - **Property 1: Encoder character constraint**
    - For any non-empty string, `encode(input).numericCode` must match `/^[0-9 *#]+$/`
    - Use `fc.string({ minLength: 1 })` as the arbitrary; run 100 iterations
    - **Validates: Requirements 1.2**

  - [x]* 3.3 Write property test — Property 2: Pager_Text_Line length bound
    - **Property 2: Pager_Text_Line length bound**
    - For any non-empty string, `encode(input).textLine.length <= 20`
    - Use `fc.string({ minLength: 1 })`; run 100 iterations
    - **Validates: Requirements 1.3**

- [x] 4. Implement the Decoder (`src/core/decoder.js`)
  - Import `lookupCode` and `DICTIONARY` from `codes.js`
  - Implement input validation: throw `TypeError` with message `"Invalid characters in numeric code: use only 0-9, space, * and #"` when the input contains characters outside `[0-9 *# ]`
  - Implement greedy longest-match parsing per token: for each whitespace-delimited token try the full token as a code, then progressively shorter prefixes; on a match push a `DecodedSegment` and continue on the remainder; unmatched characters accumulate in `unrecognised`
  - Export `decode(numericCode)` returning `{ segments, unrecognised }` with JSDoc
  - _Requirements: 3.2, 3.3, 3.5, 3.6, 3.7_

  - [x]* 4.1 Write unit tests for `decoder.js`
    - Test that `decode("5201314").segments` has two entries: "I love you" and "forever"
    - Test that `decode("88").segments[0].english` equals `"bye"`
    - Test that `decode("999").segments` is empty and `unrecognised` contains `"999"`
    - Test that `decode("")` returns `{ segments: [], unrecognised: [] }`
    - Test that `decode("abc")` throws `TypeError`
    - Test that recognised entries with Chinese origin include the `chinese` field
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x]* 4.2 Write property test — Property 3: Encode–decode round-trip
    - **Property 3: Encode–decode round-trip**
    - For any non-empty string, `decode(encode(input).numericCode).segments.length >= 1`
    - Use `fc.string({ minLength: 1 })`; run 100 iterations
    - **Validates: Requirements 1.8, 3.7**

  - [x]* 4.3 Write property test — Property 4: Dictionary code lookup completeness
    - **Property 4: Dictionary code lookup completeness**
    - For every `entry` in `DICTIONARY`, `encode(entry.keywords[0]).numericCode` must include `entry.code` as a substring
    - Use `fc.constantFrom(...DICTIONARY)`; run 100 iterations
    - **Validates: Requirements 1.4**

- [x] 5. Checkpoint — core logic complete
  - Ensure all tests pass with `npm test`, ask the user if any questions arise.

- [x] 6. Implement the Share Codec (`src/core/share.js`)
  - Implement `encodeHash(message)`: serialise the `PagerMessage` to JSON, encode the UTF-8 bytes via `btoa` after a `TextEncoder` conversion, then replace `+` → `-`, `/` → `_`, strip `=` padding
  - Implement `decodeHash(hash)`: reverse the base64url substitutions, decode via `atob` and `TextDecoder`, parse the JSON, validate that `numericCode`, `textLine`, and `timestamp` are present strings; return `null` for any error
  - Export both functions with JSDoc; annotate the `PagerMessage` typedef
  - _Requirements: 5.4, 5.5, 5.6, 5.7_

  - [x]* 6.1 Write unit tests for `share.js`
    - Test that `decodeHash("")` returns `null`
    - Test that `decodeHash("!!!!")` returns `null`
    - Test that `decodeHash` returns `null` for valid base64url JSON missing required fields
    - Test a known message round-trips correctly (encode then decode)
    - _Requirements: 5.4, 5.5, 5.6_

  - [x]* 6.2 Write property test — Property 5: Share-link round-trip
    - **Property 5: Share-link round-trip**
    - For any `PagerMessage` record, `decodeHash(encodeHash(msg))` must return a non-null object whose `numericCode`, `textLine`, and `timestamp` are strictly equal to the originals
    - Use `fc.record({ numericCode: fc.stringMatching(/^[0-9 *#]{1,30}$/), textLine: fc.string({ maxLength: 20 }), timestamp: fc.constant(new Date().toISOString()), source: fc.constantFrom("encoded","shared","decoded") })`; run 100 iterations
    - **Validates: Requirements 5.5**

  - [x]* 6.3 Write property test — Property 6: Hash URL-safety
    - **Property 6: Hash URL-safety**
    - For any `PagerMessage`, `encodeHash(msg)` must match `/^[A-Za-z0-9\-_]*$/`
    - Use `fc.record({ numericCode: fc.string(), textLine: fc.string(), timestamp: fc.string() })`; run 100 iterations
    - **Validates: Requirements 5.7**

- [x] 7. Implement Inbox_UI and computeFade (`src/ui/inbox.js`)
  - Implement and export `computeFade(ageHours)` exactly as specified in the design (linear ramp from 1.0 at 24 h to 0.2 at 168 h, clamped at both ends)
  - Implement `createInboxUI(opts)`: initialise from `localStorage` on construction (catch all errors, set `_storageAvailable = false` and display `#inbox-notice` on failure); store messages in an in-memory array newest-first
  - Implement `prepend(msg)`: insert at index 0, trim to `maxMessages` (default 50), persist to `localStorage` if available, call `_render()`
  - Implement `clear()`: empty the array, clear `localStorage` key, call `_render()`
  - Implement `getAll()`: return a shallow copy of the in-memory array
  - Implement `_render()`: build `<li>` elements with `data-timestamp`, `--opacity` custom property (via `computeFade`), `inbox-entry--ghost` class when age ≥ 7 days, `tabindex="0"`, `role="listitem"`, `aria-label` combining textLine, numericCode, and relative timestamp from `_relativeTime()`
  - Implement `_relativeTime(isoString)`: return human strings "just now", "X hours ago", "X days ago"
  - Export `createInboxUI` and `computeFade` with JSDoc
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [x]* 7.1 Write unit tests for `inbox.js`
    - Test that `computeFade(0)` returns `1.0`
    - Test that `computeFade(24)` returns `1.0`
    - Test that `computeFade(96)` returns approximately `0.6`
    - Test that `computeFade(168)` returns `0.2`
    - Test that `computeFade(10000)` returns `0.2`
    - Test that `createInboxUI().getAll()` returns `[]` initially
    - Test that after `prepend` the first item in `getAll()` is the most recent message
    - _Requirements: 4.3, 4.4, 4.5_

  - [x]* 7.2 Write property test — Property 7: Inbox size invariant
    - **Property 7: Inbox size invariant**
    - For any array of N > 50 PagerMessages, after prepending all of them `inbox.getAll().length <= 50`
    - Use `fc.array(fc.record({ numericCode: fc.constant("520"), textLine: fc.constant("hi"), timestamp: fc.constant("2026-01-01T00:00:00Z") }), { minLength: 51, maxLength: 200 })`; run 100 iterations
    - **Validates: Requirements 4.3**

  - [x]* 7.3 Write property test — Property 8: LCD fade opacity range
    - **Property 8: LCD fade opacity range**
    - For any non-negative `ageHours`, `computeFade(ageHours)` is in `[0.2, 1.0]`
    - Use `fc.float({ min: 0, max: 10000, noNaN: true })`; run 100 iterations
    - **Validates: Requirements 4.4, 4.5**

- [x] 8. Checkpoint — all property tests passing
  - Run `npm test` and confirm all 8 property tests pass. Ask the user if any questions arise before proceeding to UI components.

- [x] 9. Implement Audio_Engine (`src/ui/audio.js`)
  - Implement `createAudioEngine()`: create `AudioContext` lazily on the first `beep()` call (wrap construction in try/catch; set `ctx = null` on failure)
  - Implement `_playTone(startTime)`: create an `OscillatorNode` (type `"square"`, frequency 880 Hz) connected to a `GainNode`; apply the design envelope (10 ms attack to 0.4, 150 ms sustain, 50 ms release to 0); stop the oscillator 25 ms after gain reaches 0
  - Implement `beep()`: call `_playTone(ctx.currentTime)` then `_playTone(ctx.currentTime + 0.30)`; guard with `if (!ctx) return`
  - Export `createAudioEngine` with JSDoc
  - _Requirements: 2.3, 2.9_

- [x] 10. Implement Pager_Display (`src/ui/pager.js`)
  - Implement `createPagerDisplay({ audio })`: bind to `#pager-code`, `#pager-text`, `#pager-arialive` DOM elements
  - Implement `deliver(msg)`: set text content on `#pager-code` and `#pager-text`; update `#pager-arialive` with `msg.textLine`; add CSS class `pager--active` (remove it after animation ends using `animationend` event or a 1-second `setTimeout`); call `deps.audio.beep()`; call `navigator.vibrate([200, 100, 200])` guarded by `if (navigator.vibrate)`
  - Implement `clear()`: reset text content and remove `pager--active`
  - Export `createPagerDisplay` with JSDoc
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 2.8_

- [x] 11. Implement Station_UI (`src/ui/station.js`)
  - Implement `createStationUI({ encode, onMessage })`: bind to the encode form, input field (`#station-input`), submit button, and error element (`#station-error`)
  - Implement the form submit handler: trim the input; if empty, set `#station-error` text and return without calling `encode`; otherwise call `encode(value)`, wrap the result into a `PagerMessage` with `timestamp = new Date().toISOString()` and `source = "encoded"`, call `onMessage(msg)`, clear the input, and return focus to the input
  - Implement `focus()` and `reset()` methods on the returned object
  - Ensure the form can be submitted with the Enter key on the input and via Tab + Enter on the submit button
  - Export `createStationUI` with JSDoc
  - _Requirements: 1.1, 1.6, 1.7, 1.9_

- [x] 12. Add decode mode UI wiring within Station_UI or a separate decode handler
  - Add a second form/input area in `index.html` for decode mode (distinct from the encode input, with its own `#decode-input` and `#decode-output` elements)
  - In `src/ui/station.js` (or a lightweight inline handler in `main.js`): on decode form submit, call `decode(numericCode)` from `decoder.js`; on `TypeError` display the error text in `#decode-output`; on success render each segment's `english` (and `chinese` if present) into `#decode-output`; when no segments found display "No known codes found"
  - Ensure the decode input is keyboard-operable (Enter to submit, Tab to reach button)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.8_

- [x] 13. Implement `src/main.js` bootstrap and wiring
  - Implement `init()` following the design bootstrap sequence: `createAudioEngine()` → `createPagerDisplay({ audio })` → `createInboxUI()` → `createStationUI({ encode, onMessage: handleMessage })`
  - Implement `handleMessage(msg)`: call `pagerDisplay.deliver(msg)`, `inboxUI.prepend(msg)`, set `location.hash = '#' + encodeHash(msg)`
  - On `DOMContentLoaded`, check `location.hash`; if non-empty slice off `#`, call `decodeHash`; on success call `handleMessage` with `source = "shared"`; on `null` ignore and show default empty state
  - Bind `#copy-link` button: copy `window.location.href` to clipboard via `navigator.clipboard.writeText`; on success update an `aria-live` region with "Copied!"; fall back to `window.prompt` if Clipboard API is unavailable
  - Bind `#clear-inbox` button to `inboxUI.clear()`
  - Export `init` and call it via `document.addEventListener('DOMContentLoaded', init)`
  - _Requirements: 1.1, 4.1, 4.2, 4.7, 5.1, 5.2, 5.3, 5.6, 5.8_

- [x] 14. Checkpoint — full wiring complete
  - Open `index.html` in a browser (no server needed) and manually verify: encode a message, see it on the pager display with beep; decode `5201314`; check the inbox persists on reload; share link round-trips. Run `npm test` to confirm all tests still pass. Ask the user if questions arise.

- [x] 15. Write the CSS LCD theme and haunted effects (`styles/main.css`)
  - Implement the green-on-dark LCD base style: `--lcd-green` foreground on `--lcd-dark` background for the pager element; monospace font (`Press Start 2P` or system monospace fallback with no external network request)
  - Implement the `pager--active` keyframe animation for the green backlight glow (minimum 1-second duration)
  - Implement `--opacity` CSS custom property consumption on `.inbox-entry` (each `<li>` sets `opacity: var(--opacity)`)
  - Implement the `.inbox-entry--ghost` visual indicator (e.g. a faint pulsing or desaturated style for messages older than 7 days)
  - Implement layout: station form, pager display, decode section, inbox list stacked or side-by-side; responsive enough to be legible on a phone
  - _Requirements: 2.5, 2.6, 4.4, 4.5_

- [x] 16. Accessibility and polish pass
  - Verify `index.html` contains an `aria-live="polite"` region (`#pager-arialive`) that `Pager_Display.deliver` writes to
  - Verify `index.html` contains an `aria-live` region for the "Copied!" clipboard feedback
  - Add `aria-label` attributes to icon-only buttons (clear inbox, copy link)
  - Confirm all interactive controls are reachable and operable by keyboard alone (Tab order, visible focus rings)
  - Add a `<meta name="viewport">` tag and ensure no horizontal overflow on narrow screens
  - Confirm no external network requests at runtime (no CDN fonts, no remote scripts): fonts are either system fallbacks or inlined / locally bundled
  - _Requirements: 1.9, 2.7, 3.8, 4.9, 5.8_

- [x] 17. Final checkpoint — all tests pass and site is deploy-ready
  - Run `npm test` and confirm zero failures across all unit and property tests
  - Confirm `index.html` opens from the filesystem without a server (file:// or a local static server)
  - Confirm no console errors in a modern browser
  - Ask the user if any questions arise before closing out.

- [x] 18. Encoder improvements: multi-word phrase matching, operator-style text line, expanded dictionary

  **Goal:** Eliminate stopword-splitting artefacts (e.g. "I love you" being matched as "I … you … I" through individual keyword hits), produce uppercase pager-operator-style text lines, and expand the code dictionary.

  - [x] 18.1 Rewrite `src/core/encoder.js` with greedy multi-word phrase matching
    - Build a phrase index from all natural-language keywords in the dictionary, sorted by descending word count then descending character length.
    - Replace the single-token `findEntry` loop with `matchPhrase(tokens, startIdx)`: at each position, try every phrase in order (longest first), consuming as many tokens as the phrase contains when it matches.
    - This ensures "I love you" is matched as one unit (`520`) rather than split into "I" (`0`) + "love" (`520`) + "you" (`2`).
    - Apply `numericFallback` only for tokens not consumed by any phrase match.
    - _Requirements: 1.2, 1.3, 1.4_

  - [x] 18.2 Build operator-style `textLine`
    - Join matched English meanings, uppercase the result, truncate to 20 characters at a word boundary where possible (hard-cut otherwise).
    - For fully-fallback input (no dictionary hits), uppercase the raw input and truncate.
    - _Requirements: 1.3, 1.5_

  - [x] 18.3 Expand `src/core/codes.js` dictionary
    - Added codes: `5201314` (I love you forever), `584` (I swear), `770` (kiss), `1001314`, `100`, `131`, `0748`, `246`, `687`, `630`, `233`, `404`, `886`.
    - Multi-word keywords added for existing codes: "call me back", "help me", "pls call", "miss you", "see you later", "i'm crying", "so sad", etc.
    - Digit codes `3`, `4`, `5`, `7` added back with empty keywords to ensure the encode→decode round-trip property holds for all numeric fallback outputs.
    - Removed duplicate `code:"1"` entry that was present in the original.
    - _Requirements: 1.4, 3.2, 3.3_

  - [x] 18.4 Add property and unit tests in `test/encoder.test.js`
    - **Property 3: textLine is always uppercase** — `fc.string({ minLength: 1 })`, 200 runs.
    - **Property 5: Multi-word phrase produces single code segment** — regression test for specific phrases: "I love you" → `520`, "save me" → `995`, "call me back" → `995`, "miss you" → `1573`, "see you" → `88`.
    - Unit tests: `encode("I love you forever")` produces `5201314` or `520 1314`; `encode("call me back")` → `995`; `encode("miss you")` → `1573`; textLine is uppercase; no stopword-splitting artefacts.
    - Updated Property 4 to skip dictionary entries with empty `keywords[]` (pure digit placeholders not reachable from text input).
    - _Requirements: 1.2, 1.3, 1.4_

  - [x] 18.5 Fix `test/decoder.test.js` for new combined `5201314` entry
    - `decode("5201314")` now resolves to the single combined entry "I love you forever" (greedy longest-match). Updated the test assertion from "must produce exactly 2 segments" to "must include love/forever meaning in at least 1 segment".
    - _Requirements: 3.2, 3.3_

- [x] 19. Add Demo button for screen recordings
  - Create `src/core/demo.js`: export `DEMO_MESSAGES` array (3 messages: "I love you forever, call me back", "Meet me at midnight", "Help me") and `validateDemoMessages()` function.
  - Create `src/ui/demo.js`: export `createDemo({ messages, inputSetter, submitForm })` returning an async controller with `run()` and `isRunning()` methods. `run()` types each message with 3-second pauses.
  - Add a **👻 Demo** button to the station form in `index.html` (type="button").
  - Wire the demo in `src/main.js`: import `DEMO_MESSAGES` and `createDemo`, bind the button click to `demo.run()`.
  - Write unit tests in `test/demo.test.js`: validate structure of `DEMO_MESSAGES`, check `validateDemoMessages()` returns true.
  - Run `npm test` to verify all 68 tests pass (6 new demo tests).
  - Update README with a **Demo** section and add both `demo.js` files to the project structure.
  - Append this task to `tasks.md`.
  - _Requirements: Product vision for recording-friendly demo_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; all 8 property tests are marked optional because core behaviour is covered by unit tests, but they are strongly recommended
- Property test tasks reference exact property numbers from `design.md` for traceability
- Checkpoints (tasks 5, 8, 14, 17) are hard stops to verify the build is green before moving on
- `computeFade` is in `src/ui/inbox.js` but exported for testability in Node without a DOM
- `createInboxUI` calls DOM APIs; Property 7 tests it in isolation using its pure in-memory path (no localStorage), which works in Node because `localStorage` will be unavailable and the in-memory fallback activates

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 7, "tasks": ["8"] },
    { "id": 8, "tasks": ["9", "10", "11"] },
    { "id": 9, "tasks": ["12"] },
    { "id": 10, "tasks": ["13"] },
    { "id": 11, "tasks": ["14"] },
    { "id": 12, "tasks": ["15", "16"] },
    { "id": 13, "tasks": ["17"] }
  ]
}
```
