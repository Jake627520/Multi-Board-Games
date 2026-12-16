# Change 023 Design

`PluginRegistration.load` may return a board engine or a puzzle engine. The registry branches on `manifest.runtime`.

- `turn-based` and `hidden-info` still go through `adaptEngine` and still require `getLegalMoves`.
- `puzzle` goes through `adaptPuzzle` and requires `initialize`, `input`, `validate`, `complete`, `serialize`, and `deserialize`.
- `realtime` throws before the loader runs.

`GameRegistry` is not given puzzle ids. Home resume checks `hasAutosave` or `hasPuzzleProgress`. New Game clears both stores. Puzzle boards keep their own state. They do not open a `GameSession`.
