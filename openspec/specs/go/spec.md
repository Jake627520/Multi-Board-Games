# Go

## Requirement: 9×9 Chinese area rules

The engine SHALL play on 9×9 with Black first, capture groups with no liberties, forbid suicide, and forbid any move that recreates an earlier stone arrangement (positional superko, which includes simple ko). The game ends after two consecutive passes. Score is Chinese area (stones plus empty points adjacent only to that color) with 7.5 komi for White. Dead stones are not removed automatically.

### Scenario: Komi
- **Given** an empty board
- **When** both players pass
- **Then** White wins by 7.5

### Scenario: Ko
- **Given** a capturing move
- **When** the immediate recapture would restore the previous arrangement
- **Then** that recapture is illegal
