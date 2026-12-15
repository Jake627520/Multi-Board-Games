# Design: 020-ai-search-efficiency

## What is already there

- Xiangqi and Gomoku Level 2 are depth-2 minimax with alpha-beta. Xiangqi orders captures, then checks. Gomoku orders by the one-ply pattern heuristic and keeps 12 root / 8 inner candidates.
- Xiangqi's root already widens alpha by epsilon so near-best moves keep an exact score. `orderMoves` applies every move to see if it gives check, and the search applies that same move again.
- `src/games/shared/hash.ts` is FNV-1a for repetition and saves. It is not a transposition key.
- Banqi Level 1 determinizes once and plays greedily. Level 2 reads revealed pieces only. Sampled 2-ply minimax lost to Level 1 and is not restored.
- The session passes `projectView(...)` into `selectMove`. Banqi moves are coordinates. Neither fact changes.

## Xiangqi

`orderMoves` returns the position it already built. The recursive search uses that position and does not call `applyMoveUnchecked` again. Ordering is still capture value, then check. The root alpha window is unchanged. With `rng = () => 0` the selected move is unchanged. The frozen opening search generates 2132 positions. Reusing the ordered position measured 1964: ordering still applies every move to see if it gives check, and the removed second apply is only the moves the recursion actually entered.

A leaf used to call `isGameOver` (which generates moves) and then `evaluateState` (which generates them again). Depth 0 now evaluates once. Terminal flags already stored on the state (`winner`, `isDraw`) still return immediately.

## Gomoku

Root moves share xiangqi's epsilon window: after a score `best`, the next root move is searched with alpha `best - epsilon`. A cutoff means the true score is at most `best - epsilon`, so the move cannot enter the tie set. Moves inside the tie set are still searched with a window wide enough to return an exact score. Candidate generation and depth stay as they are. On a white immediate-win position the frozen search generated 92 positions and the windowed search generated 22.

## Why there is no transposition table

An exact-score cache keyed by a Zobrist hash of the board was wired up and then removed. Depth-2 leaves did not repeat: 0 hits on the xiangqi opening, on four seeded xiangqi plies, on a gomoku win, and on a four-stone gomoku position. Hashing every leaf to store a score that is never read again makes the search slower. `hash.ts` is unchanged and is still only the repetition and save hash.

## Banqi

Level 1 scores every legal move on four independent determinizations and averages. Flips stay a constant, so the samples only move a score when a guessed assignment changes a terminal result. The guess still comes from `unseenPieces`, which skips any cell that is not revealed.

Level 2's `attackedAt` gains cannon jumps. From the target, the first occupied square in a direction is a screen whether or not it is revealed. The next occupied square attacks only when it is a revealed enemy cannon that `canCapture`s the target. An adjacent cannon is the first occupied square, so it is a screen, not an attacker. The hidden screen is never passed to `canCapture`.

## Left out on purpose

Iterative deepening as a second search, the transposition table measured above, depth 3+, and a Web Worker. Reasons are in the proposal. The worker in particular does not fit the hook: cancellation today ignores the promise result, and `AiPlayer.selectMove` has no abort argument.
