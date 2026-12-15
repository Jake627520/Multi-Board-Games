# Tasks: 021-add-reversi

## Phase A: Read the runtime
- [x] Read plugin manifest, registry, turn-based adapter, Gomoku engine/AI/board, save/replay, and the hub
- [x] Confirm puzzle and realtime stay unimplemented names

## Phase B: OpenSpec
- [x] Write proposal, design, tasks, and the change spec before implementation
- [x] Register the change in `openspec/README.md` without editing changes 001–020

## Phase C: Tests first
- [x] Rules: opening, flips, illegal moves, pass, disc-count ending, draw
- [x] Engine: session undo, save/load, replay of a flip
- [x] AI: legal choice, corner over a weaker square, pass, empty-move error

## Phase D: Implementation
- [x] Engine, manifest, and turn-based registration
- [x] Level 1 heuristic and Level 2 minimax with alpha-beta
- [x] Board, hub card, and CSS using existing tokens
- [x] Serialization on the existing save/replay path

## Phase E: Verification
- [x] Update the living specs to match the code
- [x] Unit tests, `tsc --noEmit`, and `vite build`
- [x] Existing Xiangqi, Gomoku, and Banqi tests still pass
