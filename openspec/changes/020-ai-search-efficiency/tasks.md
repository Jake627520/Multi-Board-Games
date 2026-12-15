# Tasks: 020-ai-search-efficiency

## Phase A: Read the current AI
- [x] Read xiangqi, gomoku, and banqi AI, determinize, the living AI spec, and the strength tests
- [x] Confirm move ordering already exists and Banqi Level 2 is not a search

## Phase B: OpenSpec
- [x] Write proposal, design, tasks, and the change spec
- [x] Register the change in `openspec/README.md` without editing changes 001–019

## Phase C: Tests first
- [x] Freeze the current Level 2 searches as test-only baselines
- [x] Xiangqi: same `rng = 0` moves as the baseline, strictly fewer opening positions
- [x] Gomoku: frozen-search score not worse than the baseline, strictly fewer positions on an immediate win
- [x] Banqi: four determinizations, cannon jump over a face-down screen, no read of hidden identity

## Phase D: Implementation
- [x] Reuse xiangqi ordered positions and evaluate a depth-0 leaf once
- [x] Share gomoku's root alpha window
- [x] Measure a Zobrist exact-score cache, then remove it after 0 hits at depth 2
- [x] Average four banqi determinizations; teach Level 2 public cannon jumps

## Phase E: Verification
- [x] Update the living AI spec to match the code
- [x] Unit tests (419 passed), `tsc --noEmit`, `vite build`, Playwright (30 passed)
- [x] Record the measured node counts and ladder results: xiangqi opening 2132 → 1964 with the same `rng = 0` moves; gomoku immediate win 92 → 22; both existing ladders still pass
