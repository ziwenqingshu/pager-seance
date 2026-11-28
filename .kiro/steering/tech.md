---
inclusion: always
---
# Tech

- Static site, no backend, no API keys, deployable to GitHub Pages from `/docs` or root.
- Vanilla ES modules (no framework, no bundler) so the site runs by opening index.html.
- Core logic in pure functions under `src/core/` (encoder, decoder, code dictionary,
  share-link codec) with zero DOM access, so it is unit/property testable in Node.
- Sound via Web Audio API oscillators (synthesized beeps, no audio files, no copyrighted sounds).
- Tests: `node --test` with `fast-check` for property-based tests. Run `npm test`.
- Key properties: decode(encode(x)) round-trips for every dictionary code;
  share-link encode/decode round-trips for any unicode string; encoder output for
  numeric pagers contains only digits/spaces/`*`/`#`; text pager line <= 20 chars per screen.
- No external network calls at runtime; fonts bundled or system monospace.
