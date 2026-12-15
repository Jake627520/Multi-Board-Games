# Plugin Runtime Specification (Change 019)

This change spec is the delta for the plugin foundation. The living contract is `openspec/specs/game-platform/spec.md` section 6. Historical changes 001–018 are not modified.

## Requirement: Plugin Manifest

Every registered game has one manifest. The manifest is data. It is not a game engine and it is not a universal plugin interface.

Fields:

- `id`, `name`, `version`, `category`
- `runtime`: `turn-based` | `hidden-info` | `puzzle` | `realtime`
- `capabilities`: any subset of `singlePlayer`, `localMultiplayer`, `ai`, `save`, `replay`, `undo`, `hints`, `offline`, without duplicates
- optional presentation already used by the home cards: `description`, `descriptionEn`, `boardSize`, `latinName`, `accent`

`version` is `MAJOR.MINOR.PATCH`. `accent`, when present, is one of `accent`, `ink`, `jade`, `gold`.

#### Scenario: The three current games
- **Given** the production plugin registry
- **When** manifests are listed
- **Then** the order is xiangqi, gomoku, banqi
- **And** xiangqi and gomoku declare runtime `turn-based`
- **And** banqi declares runtime `hidden-info`
- **And** each declares exactly `singlePlayer`, `localMultiplayer`, `ai`, `save`, `replay`, `undo`, `offline`
- **And** none declares `hints`
- **And** presentation fields match the engine the board already shows

#### Scenario: Invalid manifest
- **Given** a manifest missing a required field, using an unknown runtime, repeating a capability, or using a bad version
- **When** it is validated or registered
- **Then** registration throws
- **And** the registry is unchanged

#### Scenario: Future runtime names
- **Given** a manifest whose runtime is `puzzle` or `realtime`
- **When** the manifest is validated
- **Then** validation succeeds
- **And** no puzzle or realtime game is added by this change

## Requirement: Registry

The plugin registry lists manifests in registration order, resolves a game by id, and reports `undefined` for an unknown id without throwing.

`GameRegistry` remains the synchronous engine table. This registry does not replace it.

#### Scenario: Resolve a registered game
- **Given** a registry with the xiangqi plugin
- **When** the hub resolves `"xiangqi"`
- **Then** it receives that game's manifest and loader

## Requirement: Runtime adapters

The platform chooses an adapter from the manifest after the game's own engine has been constructed. Games do not implement one shared plugin method list.

- `turn-based` adapter is `{ kind: "turn-based", engine }`. `engine` is the existing `GameEngine`.
- `hidden-info` adapter is `{ kind: "hidden-info", engine, observe }`. `observe(state, context)` returns `engine.projectView(state, context)` and throws if that return value is the authoritative state object.

#### Scenario: Xiangqi and Gomoku
- **Given** the production registry
- **When** xiangqi and gomoku are loaded
- **Then** each runtime kind is `turn-based`
- **And** the wrapped engine still plays through `GameSession` (move and undo)

#### Scenario: Banqi observation
- **Given** a loaded banqi hidden-info runtime and a freshly dealt board
- **When** `observe` is called
- **Then** every face-down cell is `{ id: "hidden-<row>-<col>", isRevealed: false }` with no `player`, `type`, or `rank`
- **And** the authoritative state still contains those identities
- **And** the view object is not the authoritative state

## Requirement: Load lifecycle and contained failure

`load(id)` and `loadAll()` settle. They do not reject because one game failed. A thrown loader and a rejected loader are both stored as `{ status: "failed", error }` on that id only.

Loading `puzzle` or `realtime` fails with a "not implemented" error and does not call the loader.

Successful loads are cached. A failed id can be loaded again. An unknown id returns a failure result.

The hub shows a per-game error (with retry and home) when that game's engine or board fails to load. Home cards and the other games keep working. This isolation is same-thread error handling, not a sandbox, and it does not change plaintext localStorage saves.

#### Scenario: One game fails
- **Given** xiangqi and banqi load, and gomoku's loader throws
- **When** the hub loads all three, then the user opens gomoku and afterwards opens xiangqi
- **Then** gomoku is failed and xiangqi and banqi are ready
- **And** the shell shows gomoku's error without leaving the platform
- **And** xiangqi's board still opens
