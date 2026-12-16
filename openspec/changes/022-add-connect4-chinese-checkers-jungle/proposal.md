# Change Proposal: 022-add-connect4-chinese-checkers-jungle

## 1. Why

The turn-based runtime already hosts Xiangqi, Gomoku, and Reversi. The next adopted slice adds three more perfect-information turn-based games on that same runtime: Connect Four (四子棋), Chinese Checkers (跳棋), and Jungle (鬥獸棋). Each game keeps its own engine. There is still no universal plugin interface, and puzzle and realtime stay unimplemented names.

## 2. Goal

- Register `connect4`, `chinese-checkers`, and `jungle` after reversi, runtime `turn-based`, with the same capabilities as the other board games and no `hints`.
- Connect Four: 7 columns by 6 rows. Red moves first. A piece falls to the lowest empty cell of the chosen column. Four in a row horizontally, vertically, or diagonally wins. A full board with no four is a draw. Pop-out is not used.
- Chinese Checkers: the standard 121-hole star, two players on opposite corners (red at the bottom moves first, black at the top). A turn is one step to an adjacent empty hole, or a chain of jumps over an adjacent piece of either colour into the empty hole beyond. Jumps may change direction and may stop early. A chain does not revisit a hole. Filling all ten holes of the opposite corner wins. Two-player local and human-vs-AI only.
- Jungle: the standard 7×9 board, eight ranked animals, visible pieces. Black moves first, standing in for the published blue side because the platform player union is red, black, and white. Rat captures elephant from land only. Elephant does not capture an untrapped rat. Only the rat enters the river. Lion and tiger leap the river horizontally or vertically unless a rat blocks the path. An enemy trap reduces rank to 0. Entering the opponent's den wins. A side with no legal move loses.
- Each game has Level 1 (one-ply heuristic) and Level 2 (minimax with alpha-beta), local PvP and PvE, and save, load, undo, and replay through the existing session.

## 3. Non-Goals

- Changing Xiangqi, Gomoku, Banqi, or Reversi rules or AI behaviour, except shared lists that must name the new games.
- Six-player Chinese Checkers, pop-out Connect Four, or a hidden-piece Jungle variant.
- Puzzle games, realtime games, or online multiplayer.
- A new engine contract, session type, or player-colour union.
- Binary image assets.

## 4. Acceptance Checks

1. The production plugin registry lists the three games after reversi, each `turn-based`, with the shared board capabilities and no `hints`.
2. Connect Four drops, rejects a full column, detects four directions, and draws a full board.
3. Chinese Checkers steps, jumps, chains, and wins by filling the opposite corner. A move that revisits a hole is not offered.
4. Jungle applies rank, the rat/elephant exception, river, leap, trap, den, and no-move loss.
5. Undo, save/load, and replay reproduce a move for each game. A payload whose stored winner disagrees with the rules is rejected.
6. Both AI levels of each game return a legal move, take an immediate win when one is on the board, and Level 2's value matches an unpruned minimax of the same depth.
7. The hub opens each new game in PvP and PvE. Existing Xiangqi, Gomoku, Banqi, and Reversi tests still pass.
