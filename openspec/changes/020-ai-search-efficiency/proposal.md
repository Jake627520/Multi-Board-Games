# Change Proposal: 020-ai-search-efficiency

## 1. Why

Xiangqi and Gomoku Level 2 already search with minimax and alpha-beta, and both already order moves. The xiangqi search still generates every position twice (once to order, once to recurse), and every leaf asks for legal moves twice. Gomoku searches each root move with a fresh window, so later root moves cannot prune from a move already found. Banqi Level 1 draws a single hidden-piece sample, and Level 2 never notices a cannon that jumps a face-down screen even though that screen's location is public.

This slice speeds up the two perfect-information searches and makes the banqi opponent use only information a player can see. It does not add a game, change a rule, or replace minimax.

## 2. Goal

- Xiangqi Level 2 keeps depth-2 minimax, alpha-beta, capture-then-check ordering, the epsilon tie-break, and the decisive-score shortcut. It applies each searched move once and reuses that position. A depth-0 leaf is evaluated once, instead of generating legal moves twice. On `rng = () => 0`, the chosen move stays the same as the pre-change search. The opening generates strictly fewer positions than that frozen search (2132 before this change).
- Gomoku Level 2 keeps depth 2, neighbour pruning, and the candidate caps (12 at the root, 8 inside). Root moves share one alpha window widened by the existing epsilon, same as xiangqi, so a move already shown to be worse than the best by more than epsilon is cut off. A move it selects must score, under the frozen full-window search, at least as high as the frozen move minus epsilon. A position with an immediate win generates strictly fewer positions than the frozen search, and the selected move still wins.
- Banqi Level 1 averages four determinizations drawn from the visible multiset. It still does not read the true identity of a face-down piece. Banqi Level 2 stays a revealed-piece heuristic, not sampled minimax. It treats an enemy cannon as attacking a piece when exactly one screen, face-up or face-down, stands between them, and it still does not treat an adjacent cannon as an attacker. Face-down screens are occupants only; their `player`, `type`, and `rank` are not read.
- Existing difficulty ladders still hold: Gomoku Level 2 beats Level 1, and Banqi Level 2 beats Level 1 by more than three to one under the existing attribution.

## 3. Non-Goals

- A second full-depth iterative-deepening pass. At depth 2 the cheap pass does not see the opponent's replies, and repeating the full search costs more nodes than it saves.
- A transposition table. An exact-score Zobrist cache was implemented and measured: on the xiangqi opening and on four seeded plies it recorded 0 hits (124–137 evaluations, all misses). The same was true of a gomoku win (12 evaluations, 0 hits) and a four-stone opening (29 evaluations, 0 hits). At depth 2 the visited leaves do not repeat, so the hash would run on every leaf and never pay for itself. Bound entries were not added either: a history-blind bound can disagree with xiangqi repetition and perpetual-check flags.
- Searching deeper than 2. Gomoku depth 4 was already measured as slower without a higher win rate. Xiangqi's opening budget was fixed at 2132 position generations; a full extra ply does not fit under that ceiling, and depth 3 is what a transposition table would need in order to see repeated nodes.
- A Web Worker. `selectMove` is already asynchronous, but the session hook drops a stale result with a `cancelled` flag and does not pass an abort signal. A worker would need a new cancellation seam on `AiPlayer` or a rewrite of the hook, and it would not make the search itself stronger.
- Putting Banqi Level 2 back on sampled minimax. That search lost to Level 1; Level 2 stays the cautious heuristic.
- Teaching the belief state which captured pieces are gone. The projected view has no capture record, and adding one would change the observation the AI is allowed to see.
- New games, puzzle or realtime runtimes, online play, save or replay format changes, rule changes, and workflow changes.
- Rewriting OpenSpec changes 001 through 019.

## 4. Acceptance Checks

1. Xiangqi Level 2 with `rng = () => 0` plays the same moves as the frozen depth-2 search on the opening and on seeded playout positions, and generates strictly fewer positions on the opening.
2. The opening xiangqi search still generates at most 2132 positions (the existing ceiling) and more than zero.
3. Gomoku Level 2 still plays the centre on an empty board, takes a five, and blocks a five. On a position with an immediate win it generates strictly fewer positions than the frozen search, and the frozen full-window score of its move is at least the frozen move's score minus epsilon.
4. Gomoku Level 2 still wins more paired games than Level 1, with average think time under 100 ms.
5. Banqi Level 1 calls determinization four times per move. Shuffling face-down identities, or handing the AI a full state, does not change the move. A face-down piece whose identity fields throw is never read.
6. An enemy cannon with exactly one face-down screen attacks the piece on the far side. An adjacent enemy cannon still does not. Level 2, with `rng = () => 0`, does not step a soldier onto that cannon line when a safe square scores higher. Level 2 is still not a minimax search.
7. Banqi Level 2 still wins more than three times as many paired games as Level 1.
8. Existing AI, rule, save, replay, and plugin tests stay in place and pass. `tsc --noEmit`, `vite build`, and the Playwright suite pass.
