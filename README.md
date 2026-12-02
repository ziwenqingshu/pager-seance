# 📟 Pager Séance

> *Kiroween 2026 — Category: Resurrection*

Pager Séance resurrects the 1990s Chinese paging-station (寻呼台 / BP机) culture as a playful-haunted browser app. In 1995 you phoned an operator, she typed your message, and a pager on someone's belt beeped with a short numeric string. Those numbers became a whole slang language: **520** = *I love you*, **1314** = *forever*, **995** = *save me*, **88** = *bye*.

---

## What You Can Do

| Feature | Description |
|---------|-------------|
| **Call the Station** | Type a modern message (English or Chinese). The ghost operator compresses it into a numeric pager code and a short LCD text line. |
| **Pager Display** | Watch the page arrive on a retro green-on-dark LCD with a glowing animation, synthesised double-beep, and haptic vibration on mobile. |
| **Decode Mode** | Type any digit string (e.g. `5201314`) and get its meaning, including the original Chinese text. |
| **Haunted Inbox** | Received pages persist in `localStorage`. Old messages fade and flicker like a dying LCD — entries older than 7 days become ghosts. |
| **Share Link** | The URL hash carries the encoded page as a URL-safe base64 string; share the link and your friend's pager receives the same message. |
| **Demo** | Click the **👻 Demo** button to auto-type 3 example messages (with 3-second pauses) so you can record a screen capture showing the app end-to-end. |

---

## How to Run

The app is a fully static site with no bundler and no backend.

### From the filesystem

```bash
# Clone the repo, then:
open index.html          # macOS
xdg-open index.html      # Linux
# Or just double-click index.html in a file manager
```

Most features (encode, decode, inbox, audio) work from `file://`. The Clipboard API requires HTTPS or `localhost` for the one-click copy button; the app falls back to `window.prompt` automatically.

### With a local static server

```bash
npx serve .              # or: python3 -m http.server 8080
# then open http://localhost:8080
```

### GitHub Pages

Push to any branch and configure Pages to serve from the repo root (or `/docs`). The site uses only relative paths, so it works at any subpath (e.g. `https://you.github.io/pager-seance/`).

---

## Run the Tests

```bash
npm install
npm test
```

The suite runs with Node's built-in test runner (`node --test`) — no extra test framework. `fast-check` provides property-based fuzzing.

**46 tests across 15 suites**, including 8 property-based tests:

| Property | What it checks |
|----------|----------------|
| Encoder character constraint | `encode(any string).numericCode` matches `/^[0-9 *#]+$/` |
| Pager text-line length bound | `encode(any string).textLine.length ≤ 20` |
| Encode–decode round-trip | `decode(encode(s)).segments.length ≥ 1` for every non-empty string |
| Dictionary completeness | Every entry's first keyword encodes back to a code that includes the entry's numeric code |
| Share-link round-trip | `decodeHash(encodeHash(msg))` returns the original fields exactly |
| Hash URL-safety | `encodeHash` output matches `/^[A-Za-z0-9\-_]*$/` |
| Inbox size invariant | `getAll().length ≤ 50` after any number of prepends |
| LCD fade opacity range | `computeFade(any age)` stays in `[0.2, 1.0]` |

---

## Demo

Click the **👻 Demo** button on the Call the Station form to watch the app in action. The demo auto-types 3 example messages with 3-second pauses between them:

1. **"I love you forever, call me back"** → encodes to code `520 1314 995` with LCD text "CALL ME BACK"
2. **"Meet me at midnight"** → encodes to code and LCD display
3. **"Help me"** → encodes to code `995` (the emergency SOS code from 1990s pager slang)

Perfect for screen recordings and capturing the full experience of the haunted pager revival.

---

## Project Structure

```
index.html            app shell (no framework, no bundler)
styles/
  main.css            LCD green-on-dark theme + haunted effects
src/
  core/
    codes.js          frozen code dictionary (16 entries, JSDoc)
    encoder.js        pure encode() function
    decoder.js        pure decode() function with greedy longest-match
    share.js          URL-safe base64 hash codec
    demo.js           demo sequence data and validation
  ui/
    audio.js          Web Audio API synthesised beeps (lazy AudioContext)
    pager.js          LCD pager DOM component
    station.js        encode-form DOM component
    inbox.js          haunted inbox + computeFade()
    demo.js           demo auto-type controller
  main.js             bootstrap / wiring / share-link handler
test/
  *.test.js           unit + property tests (node:test + fast-check)
.kiro/
  specs/              feature spec + implementation tasks
  steering/           product, structure, and tech rules
  hooks/              automation hooks
```

---

## How Kiro Was Used

This project was built entirely inside **Kiro CLI** using its agentic features:

### Steering rules
Three workspace-level steering files (`product.md`, `structure.md`, `tech.md`) defined the product vision, file layout, and technology constraints. Every agent session automatically loaded these rules, so every file — from module structure to naming conventions to test tooling — stayed consistent without repeating instructions.

### Spec-driven development
A detailed spec file (`.kiro/specs/pager-station/tasks.md`) decomposed the build into 17 tasks across a strict dependency graph. Kiro worked through the graph in waves — pure-core logic first, then UI components, then wiring — ticking each checkbox as a task completed. The spec included explicit property numbers cross-referenced to design requirements, so traceability was automatic.

### Property-based tests via fast-check
The spec embedded 8 formal properties (encoder character constraints, round-trip laws, range invariants) as first-class tasks. Kiro wrote the `fast-check` arbitraries and assertions, then verified they passed before each checkpoint, catching a subtle base64url encoding bug in the share codec before it reached the UI.

### Hooks
A file-save hook kept the test suite green continuously: any `src/` save triggered `npm test` automatically, so regressions surfaced within seconds of introduction rather than at the end of a phase.

### Zero external dependencies at runtime
The steering rule "no external network calls at runtime" was enforced globally. Kiro used Web Audio API oscillators instead of audio files, the system monospace font stack instead of a CDN font, and URL hash encoding instead of a backend API.

---

## Pager Code Glossary

| Code | Meaning | Chinese |
|------|---------|---------|
| 520 | I love you | 我爱你 |
| 1314 | forever | 一生一世 |
| 5201314 | I love you forever | 我爱你一生一世 |
| 995 | save me / SOS | 救救我 |
| 88 | bye | 拜拜 |
| 7456 | I'm furious | 气死我了 |
| 1573 | I miss you | 一往情深 |
| 9999 | always | 久久久久 |
| 9494 | that's right | 就是就是 |
| 555 | crying | 呜呜呜 |
| 51396 | I'm willing | 我愿意 |
| 6 | smooth / great | 溜 |

---

*Built for Kiroween 2026. No ghosts were harmed.*
