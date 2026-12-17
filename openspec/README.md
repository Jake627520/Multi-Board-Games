# OpenSpec Living Specifications & Change Lifecycle

This directory contains the authoritative living specifications and change proposals for the Multi Board Games Platform.

## Architecture Boundaries

The platform strictly adheres to three decoupled layers. Change 019 adds a plugin manifest and runtime adapters beside the existing engine contract; it does not replace `GameEngine` or `GameSession`:

1. **UI Layer (`src/ui/`)**: Pure rendering, user interaction, sound, animation. Never calculates game rules or legal moves.
2. **Game Session (`src/core/game/session.ts`)**: Generic session orchestrator managing move lifecycle, history, undo/redo stack, and serialization.
3. **Game Engine (`src/games/<game>/`)**: Independent, stateless rule engines implementing `GameEngine<State, Move>`.

```text
┌─────────────────────────────┐
│           UI Layer          │
│ src/ui/                     │
│ React / rendering / input   │
└──────────────┬──────────────┘
               │ Move
               ▼
┌─────────────────────────────┐
│        Game Session         │
│ src/core/game/session.ts    │
│ history / undo / lifecycle  │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│        Game Engine          │
│ src/games/<game>/           │
│ rules / state / moves       │
└─────────────────────────────┘
```

## Directory Structure

```text
openspec/
├── README.md
├── specs/                          # Permanent Living Specifications (Source of Truth)
│   ├── game-platform/spec.md       # Platform abstractions, GameEngine protocol, Registry
│   ├── game-session/spec.md        # Session lifecycle, move validation, history, undo, reset
│   ├── licensing/spec.md           # Open-source license and IP boundary specification
│   ├── gomoku/spec.md              # Gomoku (五子棋) board, rules, and win conditions
│   ├── reversi/spec.md             # Reversi (黑白棋) board, flips, pass, disc-count result
│   ├── connect4/spec.md            # Connect Four (四子棋) gravity, four-in-a-row, draw
│   ├── chinese-checkers/spec.md    # Chinese Checkers (跳棋) star, step, jump chain
│   ├── jungle/spec.md              # Jungle (鬥獸棋) ranks, river, trap, den
│   ├── banqi/spec.md               # Banqi (暗棋) board, first-flip colour, capture rules, draws, view projection
│   ├── persistence/spec.md         # Save envelope (v1/v2), load validation & replay-consistency, compact formats
│   ├── replay/spec.md              # Replay entry/stepping/isolation; what a Banqi replay shows
│   ├── ai/spec.md                  # AiPlayer contract, observation boundary, per-game AIs, injectable RNG
│   ├── autosave/spec.md            # Autosave slot, resume, home "continue", leave/discard confirmations
│   ├── puzzle-runtime/spec.md      # Puzzle adapter and separate save/stats
│   ├── puzzle-games/spec.md        # 2048, Minesweeper, Sudoku
│   ├── casual-games/spec.md        # Memory Match, Wordle
│   ├── realtime-runtime/spec.md    # Realtime adapter: fixed step, input, pause
│   ├── arcade-games/spec.md        # Tetris, Snake, Breakout, Pong
│   └── xiangqi/
│       ├── board/spec.md           # 9x10 grid, coordinates, river, palaces
│       ├── pieces/spec.md          # 7 piece types, 32 pieces, setup, colors
│       ├── movement/spec.md        # Movement constraints (horse leg, elephant eye, cannon screen)
│       ├── king-safety/spec.md     # Check, flying general, self-check rejection
│       └── game-end/spec.md        # Checkmate, stalemate, winner determination
└── changes/                        # Change Proposals and TDD Execution Packages
    ├── 001-create-multi-game-platform/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 002-add-xiangqi-engine/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 003-add-open-source-license/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 004-core-genericity-and-xiangqi-rules/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 005-add-gomoku-engine/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 006-ui-multi-game-platform/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 007-ai-framework/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 008-move-notation/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 009-add-banqi-engine/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 010-banqi-rules-audit/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 011-generic-player-view/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   └── tasks.md
    ├── 012-save-load-replay/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── specs/
    │   │   ├── save-load/
    │   │   ├── replay/
    │   │   └── serialization-policy/
    │   └── tasks.md
    ├── 013-gomoku-enhancement/
    │   ├── proposal.md
    │   ├── design.md
    │   └── tasks.md
    ├── 014-replay-ui-and-save-manager/
    │   ├── proposal.md
    │   ├── design.md
    │   └── tasks.md
    ├── 015-github-ci-and-repo-metadata/
    │   ├── proposal.md
    │   ├── design.md
    │   └── tasks.md
    ├── 016-xiangqi-ai-level2/
    │   ├── proposal.md
    │   ├── design.md
    │   └── tasks.md
    ├── 017-banqi-ai-level2/
    │   ├── proposal.md
    │   ├── design.md
    │   └── tasks.md
    ├── 018-platform-integration-release-audit/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── integration/
    │           └── spec.md
    ├── 019-plugin-runtime-foundation/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── plugin-runtime/
    │           └── spec.md
    ├── 020-ai-search-efficiency/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── ai/
    │           └── spec.md
    ├── 021-add-reversi/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── reversi/
    │           └── spec.md
    ├── 022-add-connect4-chinese-checkers-jungle/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       ├── connect4/
    │       │   └── spec.md
    │       ├── chinese-checkers/
    │       │   └── spec.md
    │       └── jungle/
    │           └── spec.md
    ├── 023-puzzle-runtime/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── puzzle-runtime/
    │           └── spec.md
    ├── 024-puzzle-games-pack/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── puzzle-games/
    │           └── spec.md
    ├── 025-casual-games-pack/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── casual-games/
    │           └── spec.md
    ├── 026-realtime-runtime/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       └── realtime-runtime/
    │           └── spec.md
    └── 027-arcade-games-pack/
        ├── proposal.md
        ├── design.md
        ├── tasks.md
        └── specs/
            └── arcade-games/
                └── spec.md
    ├── 028-advanced-board-games/
    │   ├── proposal.md
    │   ├── design.md
    │   ├── tasks.md
    │   └── specs/
    │       ├── chess/spec.md
    │       ├── go/spec.md
    │       └── junqi/spec.md
    └── 029-pwa-offline/
        ├── proposal.md
        ├── design.md
        ├── tasks.md
        └── specs/
            └── platform/spec.md
```

## How the Two Directories Relate

- `specs/` is the **Source of Truth** for current behaviour. Every Requirement and Scenario in the specs added in this round (`banqi`, `persistence`, `replay`, `ai`, `autosave`) carries a `Source:` line with a repository-relative `file:line`; behaviour the code does not implement is written as a **Known Limitation**, never as a feature. If a spec and the code disagree, the code is right and the spec has a bug.
- `changes/` holds **historical proposals**. They record the decision made at the time and are *not* updated when code later diverges (for example `changes/017-banqi-ai-level2/design.md` says the AI receives the full state; today it receives only the projected view). Changes superseded by a living spec carry a one-line pointer under their title.
- Older specs (`game-platform`, `game-session`, `licensing`, `gomoku`, `xiangqi/*`) predate the `Source:`-line convention.

## Spec Governance & TDD Workflow

Every new capability or rule modification follows strict TDD discipline:
1. **Spec First**: Define observable behavior in Given/When/Then scenarios.
2. **RED**: Write failing unit tests in `tests/`.
3. **GREEN**: Implement minimal code to satisfy tests.
4. **REFACTOR**: Improve design while keeping tests green.
5. **AUDIT**: Verify zero architecture leaks across layer boundaries.
