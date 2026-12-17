# Chess

## Requirement: Standard rules

The engine SHALL implement an 8×8 game with White to move first, castling, en passant, promotion to queen, rook, bishop, or knight, check, checkmate, and stalemate.

### Scenario: Opening
- **Given** the initial position
- **When** legal moves are listed
- **Then** there are 20 moves

### Scenario: Checkmate
- **Given** a back-rank mate
- **When** the side to move is in check and has no legal move
- **Then** the other side wins

## Requirement: Declared draws

The engine SHALL end the game as a draw on threefold repetition of the position key (placement, side, castling, en passant), on a halfmove clock of 100, and on insufficient material (lone kings, king and bishop or knight versus king, or same-colored bishops). Two knights versus a king are not an automatic draw.

### Scenario: Repetition
- **Given** both knights leave and return twice
- **When** the starting position occurs a third time
- **Then** the game is a draw
