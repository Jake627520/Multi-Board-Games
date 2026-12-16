# Change Proposal: 026-realtime-runtime

## Why

Milestone 3 needs arcade games to load. `realtime` was only a runtime name: the registry rejected it before calling the loader.

## Goal

Add a realtime adapter with `update`, `input`, `render`, and `pause`. `ai` is optional. The adapter runs a fixed timestep and a pause/resume lifecycle. Arcade saves use their own keys.

## Non-goals

Online play, accounts, or changes to the seven board games or the five puzzle games.
