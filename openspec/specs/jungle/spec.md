# Jungle (鬥獸棋) Specification

**Change**: 022-add-connect4-chinese-checkers-jungle

## 1. Plugin and setup

Jungle is a turn-based plugin. Id `jungle`, name 鬥獸棋, Latin name Jungle, board `7 × 9`, accent `ink`. Pieces are visible. Capabilities match the other board games and do not include `hints`.

Black moves first. Bell (1983) and Wikipedia give the first move to Blue. Black stands in for that side because the platform player union is red, black, and white. Black's pieces occupy the top; Red's occupy the bottom. The setup is the standard 180-degree mirror: Black's back rank is tiger, den, lion; Red's back rank is lion, den, tiger.

Ranks, low to high: 鼠 1, 貓 2, 狗 3, 狼 4, 豹 5, 虎 6, 獅 7, 象 8.

- **Source**: `src/games/jungle/manifest.ts:4-16`, `src/games/jungle/board.ts:6-26,28-48,87-114`.
- **Tests**: `tests/jungle/rules.test.ts`, `tests/jungle/engine.test.ts`.

## 2. Movement, capture, river, trap, and den

Pieces move one square orthogonally. A piece captures an enemy of equal or lower rank by replacement.

- The rat captures the elephant from a land square. The elephant does not capture an untrapped rat. A trapped rat has rank 0, so an elephant can capture it; "the elephant never captures a rat" is a minor variation and is not used.
- Only the rat enters the river (columns 1–2 and 4–5 of rows 3–5). A rat in the river captures only a rat that is also in the river, and a land piece cannot capture a rat in the water.
- The lion and the tiger both leap a river horizontally or vertically when no rat of either colour stands in the leap, and they may capture on the landing square. This is the modern Chinese rule (lion and tiger, both directions), not the stricter "only the lion leaps sideways" variant.
- An enemy trap (the three squares around the opponent's den) sets effective rank to 0. Any enemy piece can capture the trapped animal, and the trapped animal cannot capture. Own traps do not weaken a piece.
- A piece cannot enter its own den. Entering the opponent's den wins.
- A side with no legal move loses, which includes having no pieces left.
- `applyMove` does not mutate the previous board.

- **Source**: `src/games/jungle/rules.ts:24-37,39-61,63-140,142-184`.
- **Tests**: `tests/jungle/rules.test.ts`.

### Scenario: Den and trap

- **Given** a red piece beside the black den
- **When** it steps into the den
- **Then** red wins
- **Given** a black elephant on a red trap beside a red dog
- **Then** the dog may capture the elephant
- **Given** a black elephant on a black trap
- **Then** a neighbouring red dog may not capture it

## 3. Save, undo, and replay

Tag `JNG1` stores the 9×7 board (side code plus animal code), the side to move, the winner, and the move number. Each side has at most one of each animal. Load recomputes the winner and rejects a disagreement. Undo, save/load, and replay go through `GameSession`. Notation is the animal and the squares, for example `虎 0,0-1,0`.

- **Source**: `src/games/jungle/serialization.ts:58-104`, `src/games/jungle/notation.ts:9-12`.
- **Tests**: `tests/jungle/serialization.test.ts`, `tests/jungle/engine.test.ts`, `tests/serialization/compact-roundtrip.property.test.ts`.

## 4. AI

Level 1 scores material, advance toward the enemy den, and pieces sitting in an enemy trap. Level 2 searches to depth 3 with alpha-beta, captures first. Both play a legal move and enter an open enemy den. An empty legal-move list throws.

- **Source**: `src/games/jungle/ai.ts:12,22-40,58-141`.
- **Tests**: `tests/jungle/ai.test.ts`, `tests/ui/new-boards.component.test.ts`.
