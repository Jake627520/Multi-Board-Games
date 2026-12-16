# Realtime Runtime Delta

The living contract is `openspec/specs/realtime-runtime/spec.md`.

This change adds `adaptRealtime`, a fixed timestep of at most 5 steps per advance, pause/resume that does not fast-forward, optional `ai`, and `mbg-arcade:` storage that board and puzzle helpers do not read.
