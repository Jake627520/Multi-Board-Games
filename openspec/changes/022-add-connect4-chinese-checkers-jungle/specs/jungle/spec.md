# Jungle (鬥獸棋) — Change Spec

This change spec is the delta for adding Jungle. The living contract is `openspec/specs/jungle/spec.md`.

## Requirement: Turn-based Jungle plugin

The hub registers Jungle on the turn-based runtime.

- `id`: `jungle`
- `name`: `鬥獸棋`
- `runtime`: `turn-based`
- `boardSize`: `7 × 9`
- capabilities match the other board games and do not include `hints`

Pieces are visible. Black moves first. Black is the published blue side, painted black because the platform has no blue player.

## Requirement: Ranks, river, traps, den, and no-move loss

The board is 7 by 9 with the standard dens, three traps around each den, and two 2×3 rivers. Animals rank 鼠 < 貓 < 狗 < 狼 < 豹 < 虎 < 獅 < 象. A piece captures an enemy of equal or lower rank by moving onto it, orthogonally. The rat captures the elephant from a land square. The elephant does not capture an untrapped rat. A rat in the river is captured only by a rat that is also in the river, and a rat in the river does not capture a land animal. Only the rat enters the river. The lion and the tiger leap a clear river horizontally or vertically and may capture on landing; a rat in the leap blocks it. A piece in an opponent's trap has rank 0 and can be captured by any enemy piece. Own traps do not weaken a piece. A piece cannot enter its own den. Entering the opponent's den wins. A side with no legal move loses. `applyMove` does not mutate the previous state.

### Scenario: Den and trap

- **Given** a red piece on a square beside the black den
- **When** it steps into the den
- **Then** red wins
- **Given** a black elephant on a red trap beside a red dog
- **When** legal moves are listed for red
- **Then** the dog may capture the elephant

## Requirement: Save, undo, and replay

Serialization tag `JNG1` round-trips the board, side to move, winner, and move number. A stored winner that disagrees with the position is rejected. Undo, save/load, and replay go through `GameSession`.

## Requirement: Two AI levels

Level 1 is a one-ply material and den-distance heuristic. Level 2 is minimax with alpha-beta at depth 3. Both play a legal move and enter the opponent's den when that move is legal. An empty legal-move list throws.
