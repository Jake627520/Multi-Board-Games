# Change 026 Design

`PluginRegistration.load` may return a board engine, a puzzle engine, or a realtime engine. The registry branches on `manifest.runtime`.

- `turn-based` and `hidden-info` still go through `adaptEngine`.
- `puzzle` still goes through `adaptPuzzle`.
- `realtime` goes through `adaptRealtime`. The wrapper adds `advance`, `pause`, and `resume`. `advance` steps at `engine.stepMs` and stops after 5 steps. Paused, lost, and won states drop elapsed time.

`GameRegistry` is not given arcade ids. Home resume checks `hasArcadeProgress` as well as the board and puzzle helpers. New Game clears all three stores. Arcade boards keep their own clock. They do not open a `GameSession`.
