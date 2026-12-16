# Chinese Checkers (跳棋) — Change Spec

This change spec is the delta for adding Chinese Checkers. The living contract is `openspec/specs/chinese-checkers/spec.md`.

## Requirement: Turn-based two-player Chinese Checkers

The hub registers Chinese Checkers on the turn-based runtime.

- `id`: `chinese-checkers`
- `name`: `跳棋`
- `runtime`: `turn-based`
- `boardSize`: `121 洞`
- capabilities match the other board games and do not include `hints`

The board is the standard 121-hole star. Red's ten pieces start in the bottom corner and black's ten in the top corner. Red moves first. More than two players are not registered.

### Scenario: Opening geometry

- **Given** the initial position
- **When** holes and pieces are counted
- **Then** there are 121 holes, ten red pieces, and ten black pieces
- **And** neighbour links are symmetric
- **And** the six star tips each have two neighbours

## Requirement: Step, jump, and opposite-corner win

A step moves one piece to an adjacent empty hole. A jump hops an adjacent occupied hole into the empty hole immediately beyond, and further jumps may continue in any direction. The turn may stop after any jump. A chain does not revisit a hole, including its start. Each reachable destination is one move, along a shortest path. There are no captures. A player wins by occupying all ten holes of the opposite corner. A side with no legal move loses. `applyMove` does not mutate the previous state and rejects a move that is not in the legal list.

### Scenario: Chain

- **Given** a red piece with two jumps in a straight line
- **When** legal moves are listed
- **Then** both the intermediate landing and the far landing are legal
- **And** the start hole is not a destination

## Requirement: Save, undo, and replay

Serialization tag `CCK1` round-trips the 121 holes, side to move, winner, and move number. A stored winner that disagrees with the position is rejected. Undo, save/load, and replay go through `GameSession`.

## Requirement: Two AI levels

Level 1 is a one-ply distance heuristic. Level 2 is minimax with alpha-beta at depth 2. Both play a legal move and take a move that fills the opposite corner. An empty legal-move list throws.
