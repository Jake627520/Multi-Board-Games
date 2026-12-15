# Change Proposal: 021-add-reversi

## 1. Why

The plugin manifest, registry, and turn-based runtime already load Xiangqi, Gomoku, and Banqi. The next adopted 2.0 slice is a fourth playable game on that runtime, not a new runtime. Reversi (黑白棋; the same placement-and-flip rules are widely called Othello) is a perfect-information turn-based game: an 8×8 board, legal placement that flips flanked discs, a pass when the side to move has no placement, and a disc-count result when neither side can move.

## 2. Goal

- Register Reversi through the existing Plugin Manifest, `PluginRegistry`, and turn-based adapter. Puzzle and realtime stay names only.
- Rules: standard opening (dark discs on e4 and d5, light discs on d4 and e5, black to move); a placement is legal only when it flips at least one opponent disc in a straight line; flip every such line; pass when the side to move has no placement and the opponent does; end when neither side has a placement; winner is the larger disc count, including draws.
- Local PvP and PvE from the hub, with the same Level 1 / Level 2 difficulty control the other games use. Level 1 is a one-ply positional heuristic. Level 2 is minimax with alpha-beta. Both score corners and edges (and the squares next to a corner) from the side to move's point of view.
- Save, load, undo, and replay go through the existing session and persistence path. A pass is a recorded move so undo and replay show it. The board auto-plays a human pass so the side that cannot move does not have to click.

## 3. Non-Goals

- Changing Xiangqi, Gomoku, or Banqi rules or AI behaviour.
- Connect Four, Checkers, Animal Chess, puzzle games, or arcade games.
- Implementing puzzle or realtime game loops.
- Online multiplayer, accounts, or a server.
- A hub redesign beyond listing and opening Reversi.
- Binary image assets. The board is SVG/CSS using the existing tokens.
- A new engine contract or session type.

## 4. Acceptance Checks

1. The production plugin registry lists reversi after banqi, runtime `turn-based`, with the same capabilities as the other three games and no `hints`.
2. The opening position and the four first moves (c4, d3, e6, f5) match standard Reversi. Placing c4 flips d4.
3. Occupied squares, out-of-range squares, placements that flip nothing, and a pass while a placement exists are rejected.
4. A side with no placement passes when the opponent has one. The game ends when neither side can place, including before the board is full. The winner is the disc count; an equal count is a draw.
5. Undo restores flipped discs. A save/load round-trip and a replay reproduce the flips.
6. Level 1 and Level 2 both play a legal move, take a corner over a weaker square when that is the static evaluation, and pass when that is the only legal move. Level 2 searches with minimax and alpha-beta.
7. The hub opens Reversi in PvP and PvE. Existing Xiangqi, Gomoku, and Banqi tests still pass.
