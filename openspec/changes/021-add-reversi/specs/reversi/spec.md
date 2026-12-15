# Reversi Specification (Change 021)

This change spec is the delta for adding Reversi. The living contract is `openspec/specs/reversi/spec.md`. Historical changes 001–020 are not modified.

## Requirement: Registration

Reversi is a turn-based plugin. The production registries list it after banqi. It does not add a runtime.

Fields:

- `id`: `reversi`
- `name`: `黑白棋`
- `runtime`: `turn-based`
- `boardSize`: `8 × 8`
- `latinName`: `Reversi`
- capabilities: the same set as Xiangqi, Gomoku, and Banqi, without `hints`

#### Scenario: Hub load
- **Given** the production plugin registry
- **When** reversi is loaded
- **Then** the runtime kind is `turn-based`
- **And** the wrapped engine plays through `GameSession`

## Requirement: Opening and placement

The board is 8×8. Row 0 is the top and column 0 is the left. Rank 1 is row 0 and file `a` is column 0.

The opening discs are d4 white, e4 black, d5 black, e5 white. Black moves first.

A placement is legal only on an empty square that brackets at least one contiguous run of opponent discs against a disc of the side to move, in any of the eight straight directions. Every such run flips. Own discs and squares beyond the bracket do not flip.

#### Scenario: Four opening moves
- **Given** a new game
- **When** legal moves are listed
- **Then** they are exactly d3, c4, f5, and e6
- **And** playing c4 flips d4 from white to black and leaves black with 4 discs and white with 1

#### Scenario: Illegal placement
- **Given** a position and a square that is occupied, off the board, or flips nothing
- **When** that placement is applied
- **Then** it is rejected
- **And** the position is unchanged

## Requirement: Pass and result

If the side to move has no placement and the opponent has one, the only legal move is a pass. A pass switches the side to move and does not change the board. It is a history entry, so undo and replay include it.

The game ends when neither side has a placement, whether or not the board is full. The side with more discs wins. An equal count is a draw (`winner` null).

#### Scenario: Forced pass
- **Given** black has no placement and white has one
- **When** black passes
- **Then** the board is unchanged and it is white to move

#### Scenario: Disc count
- **Given** neither side has a placement
- **When** the result is read
- **Then** the greater disc count wins
- **And** equal counts draw

## Requirement: Opponent

PvE offers Level 1 and Level 2 on the shared difficulty control.

- Level 1 scores the position after each legal move with corner and edge weights.
- Level 2 searches that evaluation with minimax and alpha-beta.

A pass, when it is the only legal move, is the move both levels return. An empty legal-move list is an error, as with the other AIs.

#### Scenario: Corner
- **Given** a position whose legal placements are a corner capture and a weaker non-corner capture
- **When** either level selects a move with `rng` returning 0
- **Then** it plays the corner
