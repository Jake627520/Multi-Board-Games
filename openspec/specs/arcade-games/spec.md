# Arcade Games Specification

Tetris, Snake, Breakout, and Pong run on the realtime runtime. Category is `arcade`. None of them is in `GameRegistry`. Local two-player Tetris and Snake are included. There is no online play and no audio.

- **Tests**: `tests/arcade/tetris.test.ts`, `tests/arcade/snake.test.ts`, `tests/arcade/breakout.test.ts`, `tests/arcade/pong.test.ts`, `e2e/arcade.spec.ts`.

## 1. Tetris

10×20. Seven pieces, one 7-bag at a time. Clockwise rotation tries a short wall-kick list. A line clear scores 100, 300, 500, or 800 times the current level. Level is `1 + floor(lines / 10)`. Gravity is `max(4, 48 - (level - 1) * 5)` steps of 16 ms. Soft drop steps every 2 frames and scores 1 per row. Hard drop scores 2 per row, then the line score. The same seed deals the same bag. Solo play ends when the next piece cannot spawn. Two-player gives each player a well. Clearing 2, 3, or 4 lines sends 1, 2, or 3 garbage rows to the other well. A garbage row is full except one hole. The 練習 layout is one gap sized for a horizontal I; a hard drop scores 104.

## 2. Snake

20×16. The opening snake faces right and the opening food is on that row. Eating grows the snake by one, scores 1, and shortens the move interval from 8 steps toward a floor of 3. A snake dies on a wall, its own body, or the other snake. The cell a tail just left is safe. Two heads that land on one cell both die. Two-player uses a second snake. The survivor wins; a same-tick double death is a draw.

## 3. Breakout

240×300. Three lives. The ball stays on the paddle until launch. Walls and the paddle bounce it. The paddle hit sets the horizontal speed from where the ball lands. Each hit scores 10. Level 1 has 32 bricks, level 2 has 40, and level 3 has 40 with a two-hit bottom row. Clearing a level goes to the next ready serve. Clearing level 3 wins. Missing the paddle costs a life; the last life ends the run.

## 4. Pong

320×200. First to 7. Two local paddles, or the left paddle against an AI that chases the ball only after the ball has crossed mid-court, at a lower speed than the ball. The opening two-player serve is horizontal. Later serves drift up or down. Top and bottom walls bounce. A paddle bounce sends the ball back. A ball that passes a paddle scores for the other side.

## 5. Hub

Home cards offer Play when the manifest has `singlePlayer`, Two Players when it has `localMultiplayer`, and vs Computer when it has `ai`. Tetris and Snake have the first two. Breakout has Play only. Pong has Two Players and vs Computer. Pause and resume are controls in each game. A failed load shows that game's error.
