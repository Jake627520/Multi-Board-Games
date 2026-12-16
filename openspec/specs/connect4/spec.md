# Connect Four (四子棋) Specification

**Change**: 022-add-connect4-chinese-checkers-jungle

## 1. Plugin

Connect Four is a turn-based plugin, registered after Reversi.

- `id`: `connect4`. Name: 四子棋. Latin name: Connect Four. Board: `7 × 6`. Accent: `accent`.
- Runtime `turn-based`. Capabilities are the shared board set and do not include `hints`.
- Red moves first. Black is the second colour. Published sets usually use yellow for the second player; this platform's player union has no yellow.

- **Source**: `src/games/connect4/manifest.ts:4-16`, `src/games/plugins.ts`, `src/games/connect4/board.ts:19-27`.
- **Tests**: `tests/connect4/engine.test.ts`, `tests/core/plugin-registry.test.ts`.

## 2. Gravity and four in a row

The board has 6 rows and 7 columns. Row 0 is the top. A legal move is `{ row, col }` where `row` is the lowest empty cell of `col`. Columns are listed centre-first. A full column, a row that is not that landing row, and any move after the game is over are rejected. `applyMove` does not mutate the previous board.

Four consecutive discs of one colour in a horizontal, vertical, or either diagonal line win. The winner is recomputed from the board. If every cell is filled and neither colour has four, the game is a draw (`getWinner` is null and `isGameOver` is true).

- **Source**: `src/games/connect4/rules.ts:16-21,43-56,58-96`.
- **Tests**: `tests/connect4/rules.test.ts`.

### Scenario: Drop, win, draw

- **Given** an empty board
- **When** red plays column d
- **Then** the disc lands on row 5
- **Given** three red discs already on that bottom row
- **When** red plays the fourth
- **Then** red wins
- **Given** a full board with no four
- **Then** the result is a draw and there are no legal moves

## 3. Save, undo, and replay

Tag `CF41` stores the board, side to move, winner, draw flag, and move number. Load recomputes the winner and the draw flag and rejects a payload that disagrees. Undo, save/load, and replay go through `GameSession`. Notation is the file `a`–`g`.

- **Source**: `src/games/connect4/serialization.ts:37-80`, `src/games/connect4/notation.ts:6-8`, `src/games/connect4/engine.ts:8-26`.
- **Tests**: `tests/connect4/serialization.test.ts`, `tests/connect4/engine.test.ts`, `tests/serialization/compact-roundtrip.property.test.ts`.

## 4. AI

Level 1 is a one-ply window heuristic. Level 2 is minimax with alpha-beta at depth 5. Both play a legal move, take an immediate four, and block an immediate opponent four. An empty legal-move list throws. The UI uses the shared Level 1 / Level 2 labels.

- **Source**: `src/games/connect4/ai.ts:13,70-103,105-183`, `src/ui/components/ConnectFourBoard.tsx`.
- **Tests**: `tests/connect4/ai.test.ts`, `tests/ui/new-boards.component.test.ts`.

## 5. Known limitation

Pop-out (removing the bottom disc of a column) is not implemented. It is a published variant, not part of the standard game this spec describes.
