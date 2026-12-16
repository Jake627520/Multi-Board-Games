# Puzzle Games Specification

2048, Minesweeper, and Sudoku run on the puzzle runtime. Category is `puzzle`. None of them is in `GameRegistry`.

## 1. 2048

4×4. A slide merges equal tiles once per tile. Score adds the merged value. A new 2 (90%) or 4 (10%) appears after a move that changes the board. The same seed deals the same board. Reaching 2048 pauses for a continue. Undo restores the previous board, score, and generator state. `suggest` returns a legal move, or continue while the 2048 pause is showing. Statistics record plays, 2048 achievements, and the best score.

- **Source**: `src/games/2048/engine.ts`, `src/games/2048/manifest.ts`.
- **Tests**: `tests/puzzle/game2048.test.ts`, `e2e/puzzles.spec.ts`.

## 2. Minesweeper

Beginner 9×9/10, intermediate 16×16/40, expert 16×30/99. Mines are placed on the first reveal, excluding that cell and its neighbors when the board has room. A preset layout used by tests does not get that protection. Flag, chord, and flood-fill follow ordinary Minesweeper. A hint applies one forced reveal or flag. If none exists, it reveals one safe cell and says the step was not deduced. Win message is kept when the finishing hint also wins.

- **Source**: `src/games/minesweeper/engine.ts`.
- **Tests**: `tests/puzzle/minesweeper.test.ts`, `tests/puzzle/hint-sim.test.ts`, `e2e/puzzles.spec.ts`.

## 3. Sudoku

Generated puzzles have exactly one solution. The generator stops removing clues at 36 when uniqueness allows it, so a puzzle may have more clues. Notes, undo, and conflict highlighting are available. A hint fills a naked or hidden single. If none remains, it fills one solution digit and says so. Checking a finished grid accepts only the stored solution. The solution is in the save and is not rendered.

- **Source**: `src/games/sudoku/engine.ts`.
- **Tests**: `tests/puzzle/sudoku.test.ts`, `tests/puzzle/hint-sim.test.ts`, `e2e/puzzles.spec.ts`.
