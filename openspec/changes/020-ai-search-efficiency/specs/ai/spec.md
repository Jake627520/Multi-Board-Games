# AI Search Efficiency (Change 020)

This change spec is the delta for the three existing opponents. The living contract is `openspec/specs/ai/spec.md`. Historical changes 001–019 are not modified.

## Requirement: Xiangqi Level 2 searches the same tree with less repeated work

Xiangqi Level 2 remains depth-2 minimax with alpha-beta, capture-then-check ordering, epsilon 10, and the decisive-score shortcut. Each move is applied once while it is ordered, and the recursive search reuses that position. A depth-0 leaf is evaluated once. With an RNG that always returns 0, the selected move matches the frozen pre-change search on the opening and on seeded playout positions. The opening generates strictly fewer positions than that frozen search, and still no more than 2132.

#### Scenario: Opening search
- **Given** the initial xiangqi position and `rng = () => 0`
- **When** Level 2 selects a move
- **Then** the move equals the frozen baseline's move
- **And** `applyMoveUnchecked` is called fewer times than the frozen baseline
- **And** the call count is greater than 0 and at most 2132

#### Scenario: Seeded playout
- **Given** positions reached by a seeded series of legal moves
- **When** both searches select with `rng = () => 0`
- **Then** they select the same move

## Requirement: Gomoku Level 2 prunes root moves that are already out of the tie set

Gomoku Level 2 remains depth-2 minimax with neighbour pruning and candidate caps of 12 at the root and 8 inside the search. After a root score `best`, a later root move is searched with alpha `best - epsilon`. A cutoff excludes that move from the epsilon tie set. The move Level 2 selects scores, under the frozen full-window search, at least the frozen move's score minus epsilon.

#### Scenario: Immediate win costs less search
- **Given** white to move with four stones in a row and an open fifth point
- **When** Level 2 selects a move
- **Then** the move completes the five
- **And** fewer positions are generated than by the frozen search

#### Scenario: Not a weaker choice on the frozen evaluation
- **Given** a midgame position and `rng = () => 0`
- **When** the upgraded search and the frozen search each select a move
- **Then** the frozen full-window score of the upgraded move is at least the frozen move's score minus epsilon

## Requirement: Banqi Level 1 averages several visible determinizations

Level 1 scores each legal move on four determinizations and averages those scores. Each sample is built by `determinize` from pieces that are not visible. Face-down `player`, `type`, and `rank` are not read, including when the observation is a full state.

#### Scenario: Four samples
- **Given** an opening banqi view and a Level 1 AI
- **When** it selects a move
- **Then** `determinize` is called four times

#### Scenario: Hidden identity still does not affect the move
- **Given** two states that differ only by a shuffle of face-down identities, and the same seed
- **When** Level 1 selects from each, and from the projected view
- **Then** all three moves are equal

## Requirement: Banqi Level 2 sees public cannon jumps and still does not search

Level 2 remains the cautious revealed-piece heuristic. It is not minimax and it does not determinize. A revealed enemy cannon attacks a piece when exactly one occupied square lies between them. That screen may be face-down. The screen's identity is not read. An orthogonally adjacent cannon does not attack. With `rng = () => 0`, Level 2 does not move a soldier onto such a cannon line when a safe escape scores higher.

#### Scenario: Face-down screen
- **Given** a revealed soldier, a face-down piece directly between it and a revealed enemy cannon
- **When** `attackedAt` is asked about the soldier
- **Then** the soldier is attacked
- **And** the face-down piece's `player`, `type`, and `rank` are not read

#### Scenario: Adjacent cannon
- **Given** a revealed soldier orthogonally adjacent to an enemy cannon and nothing else
- **When** `attackedAt` is asked about the soldier
- **Then** the soldier is not attacked

#### Scenario: Level 2 avoids the cannon line
- **Given** a red soldier that is attacked by an adjacent enemy horse, one escape square on the cannon line above, and a safe escape, and `rng = () => 0`
- **When** Level 2 selects a move
- **Then** the move is not the square on the cannon line
