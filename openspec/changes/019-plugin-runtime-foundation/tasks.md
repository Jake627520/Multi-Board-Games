# Task Breakdown: 019-plugin-runtime-foundation

## Phase A: Read the current platform
- [x] Confirm HEAD is the post-PR-#4 main (`71c4708`) or record the newer main
- [x] Read `GameEngine`, `GameRegistry`, `createGameRegistry`, `App` board map, and the three engines
- [x] Read living `game-platform` spec and change 018 so this change does not rewrite historical specs

## Phase B: OpenSpec
- [x] Write proposal, design, tasks, and the change spec
- [x] Update `openspec/README.md` and the living `game-platform` spec

## Phase C: Tests first
- [x] Manifest validation, including puzzle/realtime as names and rejection of unknown runtimes
- [x] Registry list, resolve, duplicate registration, and unknown id
- [x] Runtime selection for xiangqi, gomoku, and banqi
- [x] Hidden-info observation does not leak face-down identity
- [x] One plugin load failure does not reject `loadAll` or take down the hub

## Phase D: Implementation
- [x] Add manifest, runtime adapters, and plugin registry under `src/core/plugin`
- [x] Register the three existing games and point their presentation fields at the manifest
- [x] Gate the hub on the load lifecycle and lazy-load boards/engines
- [x] Leave `GameEngine`, `GameSession`, save format, and rules unchanged

## Phase E: Verification
- [x] `npm run test`
- [x] `npx tsc --noEmit`
- [x] `npm run build`
- [x] `npm run test:e2e` when the browser toolchain is available
