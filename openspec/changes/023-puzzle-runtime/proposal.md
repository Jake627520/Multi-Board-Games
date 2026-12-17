# Change Proposal: 023-puzzle-runtime

Superseded for the realtime sentence by `openspec/specs/realtime-runtime/spec.md`. The rest of this proposal is historical.

## Why

Milestone 2 needs puzzle games to load. `puzzle` was only a runtime name: the registry rejected it before calling the loader.

## Goal

Add a puzzle adapter with `initialize`, `input`, `validate`, and `complete`. `suggest` is optional. Puzzle engines are not `GameEngine`s. Their saves and statistics use separate keys from board saves and replay. `realtime` stays unimplemented.

## Non-goals

A realtime loop, online play, or changes to the seven board games' rules or AI.
