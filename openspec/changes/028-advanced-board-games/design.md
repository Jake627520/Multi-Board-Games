# Design

- `GameId` adds `chess`, `go`, and `junqi`.
- Chess and Go register as `turn-based`. Junqi registers as `hidden-info`.
- Each game keeps its own engine, serialization, and AI. The session still passes `projectView(state, { player: aiColor })` into the AI.
- Junqi legal moves do not depend on the opponent's hidden rank, so the move list does not reveal it.
- Local saves still store the authoritative state, as Banqi already does. `serializeView` does not.
- Chess draws (repetition, fifty-move, insufficient material) are declared by the engine when the condition is met.
- Go does not auto-remove dead stones. Players capture them before the second pass.
- AI searches are capped: chess 2500 nodes, Go 1800 nodes, Junqi considers at most 2000 moves and does not search hidden ranks.
