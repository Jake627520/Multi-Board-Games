# Connect Four (四子棋) — Change Spec

This change spec is the delta for adding Connect Four. The living contract is `openspec/specs/connect4/spec.md`.

## Requirement: Turn-based Connect Four plugin

The hub registers Connect Four on the turn-based runtime.

- `id`: `connect4`
- `name`: `四子棋`
- `runtime`: `turn-based`
- `boardSize`: `7 × 6`
- capabilities match the other board games and do not include `hints`

### Scenario: Registry order

- **Given** the production plugin registry
- **When** manifests are listed
- **Then** `connect4` appears after `reversi`
- **And** loading it returns `{ kind: "turn-based", engine }`

## Requirement: Gravity, four in a row, and a full-board draw

The board has 6 rows and 7 columns. Row 0 is the top. Red moves first. A legal drop names the lowest empty cell of a column. Four consecutive discs of one colour in a straight horizontal, vertical, or diagonal line win. If every cell is filled and neither colour has four, the game is a draw. A full column, a row that is not the landing row, and any move after the game is over are rejected. `applyMove` does not mutate the previous state.

### Scenario: Stack and win

- **Given** three red discs already on the bottom row in columns a–c
- **When** red drops in column d
- **Then** the disc lands on the bottom row
- **And** red wins

### Scenario: Draw

- **Given** a full board with no four in a row
- **When** the position is queried
- **Then** the game is over, the winner is null, and the result is a draw

## Requirement: Save, undo, and replay

Serialization tag `CF41` round-trips the board, side to move, winner, draw flag, and move number. A stored winner or draw flag that disagrees with the board is rejected. Undo, save/load, and replay go through `GameSession`.

## Requirement: Two AI levels

Level 1 is a one-ply window heuristic. Level 2 is minimax with alpha-beta at depth 5. Both play a legal move, take an immediate connect-four, and block an immediate opponent connect-four. An empty legal-move list throws.
