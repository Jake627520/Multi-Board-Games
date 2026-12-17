# Design

- `vite` `base` stays `./`.
- The production build emits `manifest.webmanifest`, generated PNG icons, and `sw.js`. Icons are generated in the build so the repository does not gain binary files.
- The service worker precaches the built assets and falls back to `./index.html` for navigations while offline.
- The worker is registered only in production.
- Locale defaults to `zh-Hant`. Shell strings go through `translate`. Game pieces that are the notation itself (Xiangqi characters, Junqi rank labels) have an English short label where the new board draws them.
- Daily mode is an in-memory flag read once when a puzzle board mounts. It does not change the puzzle rules, only the seed of a new game.
