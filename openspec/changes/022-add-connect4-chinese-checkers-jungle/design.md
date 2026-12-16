# Design: 022-add-connect4-chinese-checkers-jungle

## 1. Placement

Three engines, each shaped like Reversi:

- `src/games/connect4/`
- `src/games/chinese-checkers/`
- `src/games/jungle/`

`GameId` gains `"connect4" | "chinese-checkers" | "jungle"`. `createGameRegistry()` and `createPluginRegistry()` register them after reversi. `loadBoard` dynamically imports each board. The adapter stays `{ kind: "turn-based", engine }`.

Accents reuse existing tokens: Connect Four `accent`, Chinese Checkers `jade`, Jungle `ink`. No new colour literals.

## 2. Rules model

### Connect Four

Row 0 is the top. A move is `{ row, col }` and is legal only when `row` is the lowest empty cell of `col`. Players are `red` then `black`. Red is the published first colour; black stands in for yellow because `Player` has no yellow. The stored winner is recomputed on load.

### Chinese Checkers

Holes use doubled coordinates so the six neighbours of `(x, y)` are `(x±2, y)` and `(x±1, y±1)`. The star is the usual 17-row outline (1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1) and has 121 holes. Red starts on rows 13–16 and goals on rows 0–3. Black is the opposite. Red moves first; the published game does not fix a first colour.

A move is `{ from, to, path }` where `from` and `to` are hole ids and `path` is the landing ids. Steps have a one-id path. Jumps are a BFS over reflections `2 * over - from`. Each destination is offered once, along a shortest path. The side triangles are in play. Pieces may leave the goal (the optional "locked goal" rule is not used). A side with no legal move loses; published rules assume a move exists, and this is how a fully blocked side ends.

### Jungle

Rows 0–8 from Black's back rank, columns 0–6 left to right. Black dens and traps are at the top, Red's at the bottom. Setup is the standard 180-degree mirror: Black's back rank is tiger, den, lion; Red's back rank is lion, den, tiger.

Black moves first. Bell (1983) and Wikipedia give the first move to Blue. This board paints that side black because the shared `Player` union is `"red" | "black" | "white"` and adding blue would touch every shared UI switch. Ranks are 鼠 1, 貓 2, 狗 3, 狼 4, 豹 5, 虎 6, 獅 7, 象 8.

River squares are columns 1–2 and 4–5 of rows 3–5. Lion and tiger both leap horizontally and vertically (the modern Chinese rules used by Leiden and Zhang 2019, not the stricter "lion only" horizontal leap). A rat of either colour in the leap blocks it. An enemy trap sets effective rank to 0, so any enemy piece can capture the trapped animal, including an elephant capturing a trapped rat. That last case is the main published rule; "the elephant never captures a rat" is the minor variation and is not used. Own traps do not weaken. Own den is illegal. Opponent den wins. Capturing every enemy piece is a loss for the side that then has no move.

## 3. AI

All six players take `AiOptions` and `pickWithinEpsilon`. A terminal win outranks any positional score.

- Connect Four Level 1 scores the position after the drop (windows of four, centre columns, and an immediate opponent win). Level 2 is minimax, depth 5, alpha-beta, centre columns first.
- Chinese Checkers Level 1 scores one ply by hex distance to the opposite tip, plus a bonus for holes already inside the goal. Level 2 searches that evaluation to depth 2.
- Jungle Level 1 scores material, a small advance toward the enemy den, pieces sitting in an enemy trap, and an immediate den entry by the side to move. Level 2 searches to depth 3. Captures are ordered first.

The UI keeps the shared "Level 1 (啟發式)" / "Level 2 (Minimax)" labels.

## 4. UI

`ConnectFourBoard` is a 7×6 grid; any empty cell of a legal column drops the piece. `ChineseCheckersBoard` positions one button per hole. `JungleBoard` is a 7×9 square grid with river, trap, and den squares, and pieces use the existing red/black seal style. From-to games select a piece, then a destination. Coarse pointers confirm the destination with the existing tap bar. The hub lede counts seven games. Thumbnails are CSS.

## 5. What stays put

Xiangqi, Gomoku, Banqi, and Reversi engines, AIs, and save codecs are not edited. Puzzle and realtime still fail to load and still do not call their loader.
