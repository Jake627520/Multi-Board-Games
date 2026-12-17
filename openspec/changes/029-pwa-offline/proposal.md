# PWA, language, tutorials, and daily challenges

The hub can be installed and started from a cache. Asset URLs in the service worker and manifest are relative (`./`) so they follow the GitHub Pages base path `/Multi-Board-Games/` without hard-coding the host.

Traditional Chinese stays the default. English is a second locale stored in `mbg-locale`. Every registered game has a rules dialog. 2048, Minesweeper, Sudoku, Memory Match, and Wordle have a daily challenge seeded by the calendar date. Wordle already selected its answer that way; the other four now start from `daily:<game>:<date>` when the daily button is used. Saves stay in localStorage.
