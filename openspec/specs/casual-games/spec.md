# Casual Games Specification

Memory Match and Wordle run on the puzzle runtime. Category is `casual`.

## 1. Memory Match

Solo or local two-player. Sizes are intro (2 pairs), small (6), classic (8), and large (18). A turn flips two cards. A match stays up and, in two-player, the same player goes again. A mismatch stays up until resolve, then the other player goes. Solo records moves and time. Two-player records pair scores. The last eight match records are kept in puzzle statistics.

- **Source**: `src/games/memory/engine.ts`, `src/games/memory/manifest.ts`.
- **Tests**: `tests/casual/memory.test.ts`, `e2e/puzzles.spec.ts`.

## 2. Wordle

Five-letter words, six guesses. The answer list and the larger guess list are original common-word lists, not the New York Times lists. A calendar date selects a stable daily answer. Practice uses a seed. Greens are marked first. Remaining letters are marked yellow from left to right, so a repeated guess letter cannot take a second copy the answer does not have. An unknown word does not spend a guess. Daily statistics track plays, wins, the current and best streak, and the six-bin guess distribution. Practice does not change the daily streak.

- **Source**: `src/games/wordle/engine.ts`, `src/games/wordle/words.ts`.
- **Tests**: `tests/casual/wordle.test.ts`, `e2e/puzzles.spec.ts`.
