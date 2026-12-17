# Realtime Runtime Specification

## 1. Scope

Arcade games use a realtime runtime. They do not implement `GameEngine` or `PuzzleEngine`, and they are not registered in `GameRegistry`. Board-game saves, replay, and puzzle saves are unchanged.

- **Source**: `src/core/realtime/types.ts`, `src/core/realtime/loop.ts`, `src/core/plugin/runtime.ts` (`adaptRealtime`), `src/core/plugin/registry.ts`, `src/core/realtime/storage.ts`.
- **Tests**: `tests/core/realtime-loop.test.ts`, `tests/core/arcade-storage.test.ts`, `tests/core/plugin-runtime.test.ts`, `tests/core/plugin-registry.test.ts`.

## 2. Contract

A realtime engine exposes `initialize`, `input`, `update`, `render`, and `pause`. `ai` is optional. `stepMs` is the fixed simulation step in milliseconds. `suspended` is true while the game is paused, lost, or won. `render` returns a drawing model and does not touch the DOM.

`input` applies one discrete command and does not advance the clock. `update` advances exactly one fixed step. The registry wraps a successful load as `{ kind: "realtime", engine }` and adds `advance`, `pause`, and `resume`. `adaptEngine` refuses a realtime manifest. A realtime loader that returns a board engine fails that id only, after the loader has been called.

#### Scenario: Realtime load

- **Given** a manifest with runtime `realtime` and a loader that returns the realtime methods
- **When** the registry loads that id
- **Then** the runtime kind is `realtime`
- **And** the engine is not required to expose `getLegalMoves`

## 3. Fixed step and lifecycle

`advance` adds elapsed milliseconds to an accumulator and calls `update` once per `stepMs`. A single call simulates at most 5 steps and drops the rest. While `suspended` is true, elapsed time is discarded and the accumulator is cleared, so resume does not fast-forward. When `ai` exists, `advance` asks it for the input of that step before `update`.

#### Scenario: Pause

- **Given** a running realtime clock
- **When** it is paused and more time elapses
- **Then** the state does not change
- **And** resuming continues from the paused state without replaying the paused time

## 4. Storage

Arcade progress uses `mbg-arcade:<gameId>`. Statistics use `mbg-arcade-stats:<gameId>`. `listSaves`, `hasAutosave`, and `hasPuzzleProgress` do not see those keys. A finished snapshot is not resumable. Payloads are plaintext.

#### Scenario: Isolation

- **Given** a started, unfinished arcade save
- **When** board and puzzle save helpers are queried
- **Then** the arcade game does not appear as a board save, a board autosave, or puzzle progress
- **And** the home screen can resume it
