# PWA and offline

## Requirement: Installable shell

The production build SHALL include a web app manifest with `start_url` and `scope` of `./`, and a service worker that precaches the built assets using relative URLs.

### Scenario: Offline navigation
- **Given** the service worker controls the page
- **When** the browser is offline and the page reloads
- **Then** the hub shell is served from cache

## Requirement: Language

The default locale SHALL be Traditional Chinese. English SHALL be selectable and SHALL translate the shell.

## Requirement: Rules and daily challenges

Every game SHALL have a rules dialog. 2048, Minesweeper, Sudoku, Memory Match, and Wordle SHALL be able to start from a seed derived from the calendar date.
