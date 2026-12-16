# Chinese Checkers (跳棋) Specification

**Change**: 022-add-connect4-chinese-checkers-jungle

## 1. Plugin and board

Chinese Checkers is a turn-based plugin. Id `chinese-checkers`, name 跳棋, Latin name Chinese Checkers, board `121 洞`, accent `jade`. Capabilities match the other board games and do not include `hints`.

The board is the standard 121-hole star. Holes use doubled coordinates: the neighbours of `(x, y)` are `(x±2, y)` and `(x±1, y±1)`. Row lengths from the top are 1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1. Neighbour links are symmetric. The six tips each have two neighbours.

Red's ten pieces start in the bottom corner (rows 13–16) and goal in the top corner (rows 0–3). Black is the opposite. Red moves first. The published game does not fix a first colour. Only two players are registered.

- **Source**: `src/games/chinese-checkers/manifest.ts:4-16`, `src/games/chinese-checkers/board.ts:4-26,44-83,120-128`.
- **Tests**: `tests/chinese-checkers/rules.test.ts`, `tests/chinese-checkers/engine.test.ts`.

## 2. Step, jump, and the opposite corner

A move is `{ from, to, path }`. A step has a one-hole path to an adjacent empty hole. A jump hops one adjacent occupied hole, of either colour, into the empty hole beyond (`2 * over - from`), and further jumps may change direction. The turn may stop after any jump. A chain does not revisit a hole, including its start, so each destination is offered once along a shortest path. Pieces are not captured and are not removed.

A player wins by occupying all ten holes of the opposite corner. Pieces may leave that corner; the optional "locked goal" rule is not used. Side corners are in play. A side with no legal move loses. Published rules assume a move exists; this is how a fully blocked side ends. `applyMove` does not mutate the previous holes and rejects a move that is not in the legal list.

- **Source**: `src/games/chinese-checkers/rules.ts:19-22,24-68,70-114`, `src/games/chinese-checkers/board.ts:105-108`.
- **Tests**: `tests/chinese-checkers/rules.test.ts`.

### Scenario: Step and chain

- **Given** the opening
- **When** red moves the front piece at row 13 column 0
- **Then** it may step to row 12 column 4
- **Given** a piece with two jumps in a line
- **Then** both the intermediate landing and the far landing are legal
- **And** the start hole is not a destination

## 3. Save, undo, and replay

Tag `CCK1` stores 121 hole codes (`e` / `r` / `b`), the side to move, the winner, and the move number. Each side must still have ten pieces. Load recomputes the winner and rejects a disagreement. Undo, save/load, and replay go through `GameSession`. Notation lists the start and each landing, for example `13,0-12,4`.

- **Source**: `src/games/chinese-checkers/serialization.ts:36-84`, `src/games/chinese-checkers/notation.ts:10-12`.
- **Tests**: `tests/chinese-checkers/serialization.test.ts`, `tests/chinese-checkers/engine.test.ts`, `tests/serialization/compact-roundtrip.property.test.ts`.

## 4. AI

Level 1 scores one ply by hex distance to the opposite tip, plus a bonus for holes already in the goal. Level 2 searches that evaluation to depth 2 with alpha-beta. Both play a legal move and take the step that fills the last goal hole. An empty legal-move list throws.

- **Source**: `src/games/chinese-checkers/ai.ts:12,20-40,54-137`.
- **Tests**: `tests/chinese-checkers/ai.test.ts`, `tests/ui/new-boards.component.test.ts`.

## 5. Known limitations

- Six-player Chinese Checkers is not implemented. The shared player union has three colours, and the hub only needs the usual two-player game.
- A jump chain may not revisit a hole. Some printed rules are silent; forbidding a revisit is what keeps a turn finite and is the usual computer rule.
- Pieces may leave the destination corner. The "once in the goal, stay there" rule is an optional variant and is not used.
