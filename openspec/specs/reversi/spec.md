# Reversi (黑白棋) Specification

## 1. Scope

This specification is the living contract for Reversi on the turn-based runtime. The product name is Reversi (黑白棋). The rules are the standard public-domain placement-and-flip game. Puzzle and realtime runtimes are not used.

- **Source**: `src/games/reversi/manifest.ts:4-16`, `src/games/plugins.ts`, `src/core/plugin/runtime.ts:9-12`.
- **Tests**: `tests/reversi/engine.test.ts`, `tests/core/plugin-registry.test.ts`, `tests/ui/load-playable-game.test.ts`.

## 2. Board and opening

The board is 8×8. Row 0 is the top, column 0 is the left. File `a` is column 0 and rank 1 is row 0, so algebraic `c4` is `{ row: 3, col: 2 }`.

The opening is d4 white, e4 black, d5 black, e5 white. Black moves first. The four legal opening placements are d3, c4, f5, and e6, in that row-major order.

- **Source**: `src/games/reversi/board.ts:25-36`, `src/games/reversi/notation.ts:6-9`, `src/games/reversi/rules.ts:96-101`.
- **Tests**: `tests/reversi/rules.test.ts`, `tests/reversi/serialization.test.ts`.

#### Scenario: Standard opening
- **Given** a new game
- **Then** black is to move, the four centre discs are in place, and the legal moves are d3, c4, f5, e6
- **And** playing c4 flips d4, leaving black 4 discs and white 1

## 3. Placement and flips

A placement is legal only on an empty in-bounds square that brackets at least one contiguous line of opponent discs against a disc of the side to move, in any of the eight directions. Every such line flips. Discs past the closing disc do not flip. Occupied squares, out-of-range squares, placements that flip nothing, and a pass while a placement exists are rejected with `Illegal move`. `applyMove` does not mutate the previous board.

- **Source**: `src/games/reversi/rules.ts:35-58,120-138`.
- **Tests**: `tests/reversi/rules.test.ts`.

## 4. Pass and result

If the side to move has no placement and the opponent has one, the only legal move is `{ type: "pass" }`. A pass switches the side to move, leaves the board unchanged, and is a history entry, so undo and replay include it. The human board submits that pass itself. The AI receives it through `selectMove` when it is the side to move, so the two paths do not both play it.

The game ends when neither side has a placement, including when empty squares remain. The greater disc count wins. An equal count is a draw (`winner` null, `isDraw` true). A serialized winner that disagrees with the disc count is rejected.

- **Source**: `src/games/reversi/rules.ts:84-101,120-127`, `src/ui/components/ReversiBoard.tsx:93-110`, `src/games/reversi/serialization.ts:50-90`.
- **Tests**: `tests/reversi/rules.test.ts`, `tests/reversi/engine.test.ts`, `tests/reversi/serialization.test.ts`.

#### Scenario: Pass
- **Given** black has no placement and white has one
- **When** black passes
- **Then** the board is unchanged and white is to move
- **And** undo returns to black

#### Scenario: Disc count
- **Given** neither side can place
- **Then** the side with more discs wins
- **And** 32–32 is a draw

## 5. Session, save, and replay

Reversi uses `GameEngine` and `GameSession`. Save, load, undo, and replay are the existing persistence path. Replay rebuilds flips by reapplying moves from the initial state.

- **Source**: `src/games/reversi/engine.ts:8-27`, `src/core/game/session.ts`, `src/core/persistence/replay-manager.ts:22-27`.
- **Tests**: `tests/reversi/engine.test.ts`, `tests/ui/reversi-board.component.test.ts`, `tests/serialization/compact-roundtrip.property.test.ts`.

## 6. Opponent

PvE uses the shared Level 1 / Level 2 control. Level 1 is one-ply. Level 2 is depth-4 minimax with alpha-beta. Both use the corner-and-edge weights. Switching level does not reset the game. The labels are the default "啟發式" / "Minimax" pair.

- **Source**: `src/games/reversi/ai.ts:37-56,100-206`, `src/ui/components/ReversiBoard.tsx:41-44,183`.
- **Tests**: `tests/reversi/ai.test.ts`, `tests/ui/reversi-board.component.test.ts`, `tests/ui/ai-level-preserves-game.test.ts`.

## 7. Known limitations

- There is no paired game that requires Level 2 to beat Level 1. The tests lock corner preference, the opening choice at `rng = 0`, and that Level 2's value matches unpruned minimax while visiting fewer nodes.
- A human pass is submitted by the board, not by a pass button. The move still appears in the record as 虛手.
