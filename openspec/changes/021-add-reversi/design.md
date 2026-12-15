# Design: 021-add-reversi

## 1. Placement

Reversi is a new engine under `src/games/reversi/`, registered like the other three:

- `GameId` gains `"reversi"`.
- `createGameRegistry()` and `createPluginRegistry()` register it after banqi.
- `loadBoard("reversi")` dynamically imports `ReversiBoard`.
- Manifest runtime is `turn-based`. The adapter stays `{ kind: "turn-based", engine }`. No new runtime.

The synchronous `GameEngine` contract is unchanged. Pass, flip, and disc-count results are expressed with that contract.

## 2. Rules model

Coordinates are 0-indexed, row 0 at the top, column 0 at the left. Algebraic notation uses files `a`–`h` and ranks `1`–`8` with rank 1 on row 0, so the opening is d4 white, e4 black, d5 black, e5 white.

A move is `{ type: "place", row, col }` or `{ type: "pass" }`.

`getLegalMoves`:

- If the side to move has at least one flipping placement, those placements in row-major order.
- Otherwise, if the opponent has a placement, a single pass.
- Otherwise the game is over and the list is empty.

`applyMove` of a placement writes the disc and flips every bracketed line, then gives the turn to the opponent. It does not skip the opponent inside that call. If neither side can then place, it records the disc-count winner (or a draw). `applyMove` of a pass only switches the side to move. The previous state is not mutated, so session undo snapshots stay intact.

A pass is its own history entry. Replay replays it by calling `applyMove`, which is how `ReplayManager` already rebuilds positions.

## 3. AI

Both levels share one evaluation of the side that just moved, or of the search root:

- A fixed 8×8 weight table: corners high, the adjacent edge and diagonal squares low, other edge squares moderate, the centre quiet.
- A small mobility term (own placements minus opponent placements).
- A terminal score from the disc difference, larger than any positional score, so a finished win outranks a corner.

Level 1 scores each legal move one ply deep. Level 2 is minimax, depth 4, alpha-beta, moves ordered by the same static score. Ties use the existing `pickWithinEpsilon` helper and an injected RNG. The UI labels stay the shared "Level 1 (啟發式)" / "Level 2 (Minimax)" pair, because that description is true for this game.

## 4. UI

`ReversiBoard` follows `GomokuBoard`: `useGameSession` with autosave, `BoardSidePanel` for mode, side, difficulty, replay, and saves, and tap-to-confirm on a coarse pointer. Discs reuse the existing stone styles. Legal empty squares are marked with a CSS dot. The board auto-submits a human pass; the AI receives a pass through `selectMove` when it is the only legal move, so the two paths do not both submit it.

The hub lede counts four games. The card thumbnail is CSS, accent `gold` (the unused token). Chinese copy matches the Traditional labels already on the home cards and boards.

## 5. What stays put

Xiangqi, Gomoku, and Banqi engines, AIs, and save codecs are not edited. Puzzle and realtime still fail to load and still do not call their loader.
