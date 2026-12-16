# Tasks: 022-add-connect4-chinese-checkers-jungle

## Phase A: Read the runtime
- [x] Read plugin manifest, registry, turn-based adapter, Reversi engine/AI/board, save/replay, and the hub
- [x] Confirm puzzle and realtime stay unimplemented names
- [x] Confirm `Player` is `"red" | "black" | "white"` and accents are the four existing tokens

## Phase B: OpenSpec
- [x] Write proposal, design, tasks, and the change specs before implementation
- [x] Register the change in `openspec/README.md` without editing changes 001–021

## Phase C: Tests first
- [x] Connect Four: gravity, illegal column, four directions, draw, serialization, AI legality and a forced win
- [x] Chinese Checkers: star geometry, step, jump, chain, no revisit, opposite-corner win, serialization, AI legality
- [x] Jungle: ranks, rat/elephant, river, leap, trap, den, no-move loss, serialization, AI legality

## Phase D: Implementation
- [x] Three engines, manifests, and turn-based registration
- [x] Level 1 heuristic and Level 2 minimax with alpha-beta for each
- [x] Boards, hub cards, and CSS using existing tokens
- [x] Serialization on the existing save/replay path

## Phase E: Verification
- [x] Update the living specs to match the code
- [x] Unit tests, `tsc --noEmit`, and `vite build`
- [x] Playwright Chromium end-to-end
- [x] Existing Xiangqi, Gomoku, Banqi, and Reversi tests still pass
