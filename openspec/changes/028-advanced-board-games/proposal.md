# Advanced board games

Chess, Go 9×9, and two-player Junqi (陸戰棋) join the existing engines. Chess and Go use the turn-based runtime. Junqi uses the hidden-info runtime. No shared universal plugin interface is added.

Chess rules are implemented in this repository. chess.js is BSD-2-Clause and would be acceptable, but the runtime dependencies stay React only.

Go uses positional superko and Chinese area scoring with 7.5 komi. Junqi uses the common two-player Luzhanqi piece set. Hidden ranks are removed by `projectView` before the screen or the AI sees them.
