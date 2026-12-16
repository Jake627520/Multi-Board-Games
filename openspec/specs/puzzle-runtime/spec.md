# Puzzle Runtime Specification

## 1. Scope

Puzzle and casual games use a puzzle runtime. They do not implement `GameEngine`, `legalMoves`, or PvP turn control, and they are not registered in `GameRegistry`. The board-game session, save envelope, replay, and AI observation path are unchanged.

- **Source**: `src/core/puzzle/types.ts`, `src/core/plugin/runtime.ts` (`adaptPuzzle`), `src/core/plugin/registry.ts`, `src/core/puzzle/storage.ts`, `src/games/plugins.ts`, `src/games/registry.ts`.
- **Tests**: `tests/core/plugin-runtime.test.ts`, `tests/core/plugin-registry.test.ts`, `tests/core/puzzle-storage.test.ts`, `tests/ui/load-playable-game.test.ts`.

## 2. Contract

A puzzle engine exposes `initialize`, `input`, `validate`, and `complete`. `suggest` is optional. `serialize` and `deserialize` persist that engine's own state. They do not produce a board-game save or a replay.

The registry wraps a successful load as `{ kind: "puzzle", engine }`. `adaptEngine` still refuses to wrap a board engine as a puzzle. A puzzle manifest whose loader returns a board engine fails that id only, after the loader has been called.

`realtime` remains unimplemented. Loading it fails with "not implemented" and does not call the loader.

#### Scenario: Puzzle load

- **Given** a manifest with runtime `puzzle` and a loader that returns `initialize`, `input`, `validate`, and `complete`
- **When** the registry loads that id
- **Then** the runtime kind is `puzzle`
- **And** the engine is not required to expose `getLegalMoves`

#### Scenario: Realtime

- **Given** a manifest with runtime `realtime`
- **When** the registry loads that id
- **Then** the result is a failure
- **And** the loader is not called

## 3. Storage

Puzzle progress uses `mbg-puzzle:<gameId>`. Statistics use `mbg-puzzle-stats:<gameId>`. `listSaves` and `hasAutosave` do not see those keys. A finished snapshot is kept for the session but is not a resumable game. Payloads are plaintext, like every other local save.

#### Scenario: Isolation

- **Given** a started, unfinished puzzle save
- **When** board save and autosave helpers are queried
- **Then** the puzzle does not appear as a board save or a board autosave
- **And** the home screen can resume it

## 4. Hub

Home cards read manifests. Puzzle cards offer Play, and Two Players only when the manifest declares `localMultiplayer`. They do not offer vs Computer. A failed puzzle load shows that game's error. The other cards keep working.
