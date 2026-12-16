# Change 024 Design

Each game owns `src/games/<id>/engine.ts` and a manifest with runtime `puzzle` and category `puzzle`. Boards live in `src/ui/puzzles/` and are lazy-loaded. They are CSS grids, not ink boards.

2048 stores the generator state so save and undo reproduce the next tile. Minesweeper places mines after the first reveal. Sudoku counts solutions with a cap of two and refuses a second solution while digging clues.
