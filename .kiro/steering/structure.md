---
inclusion: always
---
# Structure

- `index.html` – app shell
- `styles/` – CSS (LCD theme, haunted effects)
- `src/core/` – pure logic: `codes.js` (dictionary), `encoder.js`, `decoder.js`, `share.js`
- `src/ui/` – DOM components: `pager.js`, `station.js`, `inbox.js`, `audio.js`
- `src/main.js` – wiring
- `test/` – `*.test.js` unit + property tests (node:test + fast-check)
- `.kiro/` – specs, steering, hooks (committed, never gitignored)
Conventions: ES modules, named exports, JSDoc on public functions, 2-space indent.
