# Change 027 Design

Each arcade game is a realtime engine plus a lazy-loaded canvas board. The canvas is drawn every animation frame. React state updates when the phase, score, or mode changes.

Tetris and Snake read `initialMode === "pvp"` as a second player. Pong reads `initialMode === "pve"` as the AI. Breakout is solo. Home buttons come from manifest capabilities, so a game does not show an opponent it does not have.

Saves stay in `mbg-arcade:`. The boards do not call `GameSession` or the puzzle storage helpers.
