# Junqi

## Requirement: Two-player Luzhanqi

The variant SHALL be two-player 陸戰棋 on a 12×5 station board with 25 pieces per side: one commander, one general, two major generals, two brigadiers, two colonels, two majors, three captains, three lieutenants, three engineers, two bombs, three mines, and one flag. The flag must be placed in a headquarters. Mines may be placed only in the back two rows. Bombs may not be placed on the front row. Camps start empty and cannot be captured. Headquarters pieces cannot move. Railway pieces move in a straight line; engineers may turn. A higher rank captures a lower rank. Equal ranks and bombs remove both pieces. Only an engineer removes a mine and survives. A bomb that enters the flag square is removed and the flag stays. Any other piece that enters the flag square wins.

### Scenario: Hidden ranks
- **Given** two positions that differ only by swapping the opponent's unrevealed flag and mine
- **When** the current player projects the view and lists legal moves
- **Then** the views match, the move lists match, and the serialized view does not name the hidden mine

## Simplifications

- A repeated full position three times is a draw.
- A side that cannot move loses.
- Pieces in headquarters cannot leave.
- Empty headquarters cannot be entered.
- The local save stores both deployments so the game can resume. The public view does not.
