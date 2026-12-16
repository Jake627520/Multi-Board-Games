# Game Platform Specification

## 1. Scope & Purpose

This specification defines the contract of the Multi Board Games Platform Core. The platform core provides a generic, decoupled protocol for board game engines and a centralized registry to discover and instantiate engines.

The platform core must remain completely agnostic of specific game rules (e.g., Xiangqi, Gomoku, Banqi, Chinese Checkers). No game-specific logic, constants, or branching (`if (gameId === 'xiangqi')`) is permitted within the core platform.

---

## 2. GameEngine Protocol Contract

Every game engine MUST implement the generic contract:

```ts
/** Optional display metadata consumed by the UI only; rules layers never read it. */
interface GamePresentation {
  readonly description?: string;
  readonly boardSize?: string;
  readonly latinName?: string;
  readonly accent?: GameAccent; // "accent" | "ink" | "jade" | "gold"
}

interface GameEngine<State, Move, ViewState = State> extends GamePresentation {
  readonly id: GameId;
  readonly name: string;

  createInitialState(): State;
  getCurrentPlayer(state: State): Player;
  getLegalMoves(state: State): Move[];
  applyMove(state: State, move: Move): State;

  isGameOver(state: State): boolean;
  getWinner(state: State): Player | null;

  serialize(state: State): string;
  deserialize(serialized: string): State;

  projectView(state: State, context: GameViewContext): ViewState;
  serializeView(viewState: ViewState): string;
}
```

The `ViewState` type parameter defaults to `State`. Games with no hidden information leave it defaulted; games with hidden information (Banqi) instantiate it with a masked view type.

### 2.1 State Immutability & Determinism

#### Scenario: Deterministic initial state generation
- **Given** a game engine implementation
- **When** `createInitialState()` is invoked multiple times
- **Then** each invocation returns a valid, independent starting state with initial player and piece configuration.

#### Scenario: State transition via legal move
- **Given** an engine and a valid game state $S$
- **When** a valid move $M \in \text{getLegalMoves}(S)$ is passed to `applyMove(S, M)`
- **Then** the engine returns a new state $S'$ with updated player turn, board layout, and move count
- **And** the original state $S$ remains unmodified.

#### Scenario: Rejection of illegal moves
- **Given** an engine and a valid game state $S$
- **When** an invalid move $M \notin \text{getLegalMoves}(S)$ is passed to `applyMove(S, M)`
- **Then** the engine throws an error indicating an illegal move
- **And** no state transition occurs.

---

### 2.2 View Projection Contract

Every engine MUST be able to project its authoritative state into a view state that is safe to hand to the UI, to a spectator, or to a public export. Projection is driven by a `GameViewContext`:

```ts
type ViewRole = "player" | "spectator";

interface GameViewContext<P = Player> {
  readonly role: ViewRole;
  readonly player: P | null;
}
```

#### Scenario: Projection is pure and non-aliasing
- **Given** an engine and a valid game state $S$
- **When** `projectView(S, context)` is invoked
- **Then** $S$ is left unmodified
- **And** the returned view state does not share a mutable board reference with $S$, so that UI-side mutation cannot corrupt the authoritative state.

#### Scenario: Engines without hidden information
- **Given** an engine for a perfect-information game (Xiangqi, Gomoku)
- **When** `projectView(S, context)` is invoked with any context
- **Then** the returned view carries the same observable content as $S$ (with the board shallow-copied)
- **And** `serializeView(viewState)` produces the same payload shape as `serialize(state)`.

---

### 2.3 Presentation Metadata (Optional)

An engine MAY additionally expose `description`, `boardSize`, `latinName`, and `accent` so that generic UI surfaces (such as the game home screen) can describe the game without any per-game branching.

#### Scenario: Engine omits presentation metadata
- **Given** an engine that declares only `id` and `name` plus the required methods
- **When** the engine is registered and rendered by a generic UI surface
- **Then** registration succeeds and the engine remains fully playable
- **And** the UI simply renders fewer descriptive lines for that game.

#### Scenario: Accent token is constrained to the existing palette
- **Given** an engine that declares `accent`
- **When** the value is read by the UI
- **Then** it must be one of the tokens already defined in the stylesheet root (`accent`, `ink`, `jade`, `gold`)
- **And** no new colour value is introduced by the engine.

---

## 3. Serialization Contract

The engine must support loss-less serialization and deserialization of any valid game state to facilitate persistence, replays, and network transfer.

`serialize` / `deserialize` operate on the **authoritative** state and are for trusted targets only. `serializeView` is the counterpart for untrusted targets and MUST only ever be handed a `ViewState`.

#### Scenario: Round-trip state serialization
- **Given** any valid game state $S$ generated by an engine
- **When** the state is serialized via `serialize(S)` to a string $T$
- **And** string $T$ is deserialized via `deserialize(T)` to a state $S_{restored}$
- **Then** $S_{restored}$ must be functionally identical to $S$
- **And** $\text{getLegalMoves}(S_{restored})$ must produce the exact same legal moves as $\text{getLegalMoves}(S)$
- **And** $\text{getCurrentPlayer}(S_{restored})$ must equal $\text{getCurrentPlayer}(S)$.

---

## 4. Game Registry Contract

The `GameRegistry` manages registered game engines using unique `GameId` identifiers.

### 4.1 Engine Registration

#### Scenario: Registering a new game engine
- **Given** an empty or existing `GameRegistry` instance
- **When** an engine with ID `"xiangqi"` is registered
- **Then** `registry.get("xiangqi")` returns the registered engine instance
- **And** `registry.list()` includes the registered engine.

#### Scenario: Duplicate engine registration rejection
- **Given** a registry that already contains an engine with ID `"xiangqi"`
- **When** an attempt is made to register another engine with ID `"xiangqi"`
- **Then** the registry throws an error indicating duplicate registration
- **And** the existing engine registration remains intact.

#### Scenario: Enumerating registered engines in registration order
- **Given** a registry with engines registered in the order `"xiangqi"`, `"gomoku"`, `"banqi"`
- **When** `registry.list()` is called
- **Then** the engines are returned in that same registration order
- **And** a generic UI surface may render one entry per engine without knowing any game id, so registering a new engine is the only step required to make it appear.

#### Scenario: Querying an unregistered engine
- **Given** a registry with no engine registered under `"gomoku"`
- **When** `registry.get("gomoku")` is called
- **Then** `undefined` is returned without error.

---

## 5. Architectural Invariants & Anti-Patterns

1. **Protocol Agnosticism**: Core types (`Position`, `Player`, `MoveRecord`, `GameEngine`) must never import or reference modules in `src/games/*`.
2. **Polymorphic Extensibility**: Board games are introduced by implementing `GameEngine<State, Move>` and registering into `GameRegistry`. Puzzle games do not implement `GameEngine` and are not registered there. They use the puzzle runtime in `openspec/specs/puzzle-runtime/spec.md`. Arcade games use the realtime runtime in `openspec/specs/realtime-runtime/spec.md` and are not registered there either.
3. **No Engine Conditionals**: Any branching on `engine.id` inside core session, registry, or utilities is strictly prohibited. The plugin registry may branch on `manifest.runtime` to choose an adapter.

---

## 6. Plugin Manifest, Registry, and Runtime Adapters

The hub discovers games through a plugin manifest and `PluginRegistry`. This does not replace `GameEngine` or the synchronous `GameRegistry`. There is no single plugin interface that every game must implement. A registration is a manifest plus a loader that returns that game's own engine. The platform then wraps the engine in the runtime named by the manifest.

```ts
type RuntimeKind = "turn-based" | "hidden-info" | "puzzle" | "realtime";

interface PluginManifest extends GamePresentation {
  readonly id: GameId;
  readonly name: string;
  readonly version: string;
  readonly category: string;
  readonly runtime: RuntimeKind;
  readonly capabilities: readonly PluginCapability[];
}
```

`puzzle` and `realtime` are legal manifest values. `puzzle` loads through `adaptPuzzle` (see `openspec/specs/puzzle-runtime/spec.md`). `realtime` loads through `adaptRealtime` (see `openspec/specs/realtime-runtime/spec.md`).

- A turn-based runtime is `{ kind: "turn-based", engine }`. Xiangqi, Gomoku, Reversi, Connect Four, Chinese Checkers, and Jungle use it. `engine` is the existing `GameEngine`.
- A hidden-info runtime is `{ kind: "hidden-info", engine, observe }`. Banqi uses it. `observe(state, context)` returns `engine.projectView(state, context)` and rejects a result that is the authoritative state object. It does not make localStorage saves confidential.

The seven board games declare capabilities `singlePlayer`, `localMultiplayer`, `ai`, `save`, `replay`, `undo`, and `offline`. `offline` means play does not need a game server. Those seven do not declare `hints`. Puzzle games may declare `hints` or `ai` on their own manifests. Arcade games declare the capabilities they actually have. None of the puzzle or arcade games are in `GameRegistry`.

### 6.1 Load lifecycle

`load(id)` and `loadAll()` settle. A loader that throws, or a loader that returns a rejected promise, is stored as a failure on that id only. Other ids still load. An unknown id returns a failure result and does not throw. A successful load is cached. A failed id can be loaded again. A `puzzle` manifest calls its loader and adapts a puzzle engine. A `realtime` manifest calls its loader and adapts a realtime engine. A loader that returns the wrong kind of engine fails that id only.

The hub mounts a board only after that game's runtime and its board module both load. A failure shows an error for that game, with retry and a way back home. The other home cards keep working.

This is same-thread error handling. It is not a sandbox: a plugin still runs with the page's privileges.

Home cards and the game switcher read manifests, so they do not import the engines. Engines and boards are loaded with dynamic `import()`.

#### Scenario: One game fails to load
- **Given** the hub lists xiangqi, gomoku, banqi, reversi, connect4, chinese-checkers, and jungle
- **When** gomoku's loader rejects and the user opens gomoku
- **Then** the shell shows an error naming gomoku
- **And** the home screen and xiangqi remain usable

#### Scenario: Banqi observation through the hidden-info adapter
- **Given** a loaded banqi runtime and a new deal
- **When** `observe` is called
- **Then** every face-down cell omits `player`, `type`, and `rank`
- **And** the returned view is not the authoritative state object

- **Source**: `src/core/plugin/manifest.ts`, `src/core/plugin/runtime.ts`, `src/core/plugin/registry.ts`, `src/games/plugins.ts`, `src/ui/load-playable-game.ts`, `src/App.tsx`
- **Tests**: `tests/core/plugin-manifest.test.ts`, `tests/core/plugin-registry.test.ts`, `tests/core/plugin-runtime.test.ts`, `tests/ui/plugin-load-failure.component.test.ts`, `tests/ui/load-playable-game.test.ts`
