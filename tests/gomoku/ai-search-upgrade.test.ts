import { describe, expect, it, vi } from "vitest";
import { GOMOKU_L2_EPSILON, createGomokuAiLevel2 } from "../../src/games/gomoku/ai";
import { createInitialState } from "../../src/games/gomoku/board";
import { applyMove, getLegalMoves } from "../../src/games/gomoku/rules";
import * as gomokuRules from "../../src/games/gomoku/rules";
import type { GomokuMove, GomokuState } from "../../src/games/gomoku/types";
import { createGomokuAiLevel2Legacy } from "../fixtures/gomoku-ai-legacy";

function winningWhite(): GomokuState {
  const state = createInitialState("freestyle");
  for (const col of [3, 4, 5, 6]) state.board[7][col] = "white";
  state.board[8][8] = "black";
  state.board[6][6] = "black";
  (state as { currentPlayer: string }).currentPlayer = "white";
  return state;
}

async function countedMove(
  select: (state: GomokuState, legal: GomokuMove[]) => Promise<GomokuMove>,
  state: GomokuState,
  legal: GomokuMove[]
): Promise<{ move: GomokuMove; positions: number }> {
  let positions = 0;
  const original = gomokuRules.applyMoveUnchecked;
  const spy = vi.spyOn(gomokuRules, "applyMoveUnchecked").mockImplementation((s, m) => {
    positions += 1;
    return original(s, m);
  });
  try {
    const move = await select(state, legal);
    return { move, positions };
  } finally {
    spy.mockRestore();
  }
}

describe("Gomoku Level 2 search efficiency", () => {
  it("still takes the win and generates fewer positions than the frozen search", async () => {
    const state = winningWhite();
    const legal = getLegalMoves(state);
    const legacy = createGomokuAiLevel2Legacy({ rng: () => 0 });
    const upgraded = createGomokuAiLevel2({ rng: () => 0 });

    const before = await countedMove((s, m) => legacy.selectMove(s, m), state, legal);
    const after = await countedMove((s, m) => upgraded.selectMove(s, m), state, legal);

    for (const move of [before.move, after.move]) {
      expect(move.row).toBe(7);
      expect([2, 7]).toContain(move.col);
    }
    // Frozen full-window search: 92 applies. The shared root window measured 22.
    expect(before.positions).toBe(92);
    expect(after.positions).toBeGreaterThan(0);
    expect(after.positions).toBeLessThanOrEqual(22);

    const oldScore = legacy.scoreMove(state, before.move);
    const newScore = legacy.scoreMove(state, after.move);
    expect(newScore).toBeGreaterThanOrEqual(oldScore - GOMOKU_L2_EPSILON);
  });

  it("does not select a worse move than the frozen search on a short opening", async () => {
    const legacy = createGomokuAiLevel2Legacy({ rng: () => 0 });
    const upgraded = createGomokuAiLevel2({ rng: () => 0 });
    let state = createInitialState("freestyle");
    const script: GomokuMove[] = [
      { row: 7, col: 7 },
      { row: 7, col: 8 },
      { row: 8, col: 7 },
      { row: 6, col: 8 },
    ];
    for (const move of script) state = applyMove(state, move);

    const legal = getLegalMoves(state);
    const oldMove = await legacy.selectMove(state, legal);
    const newMove = await upgraded.selectMove(state, legal);
    const oldScore = legacy.scoreMove(state, oldMove);
    const newScore = legacy.scoreMove(state, newMove);
    expect(newScore).toBeGreaterThanOrEqual(oldScore - GOMOKU_L2_EPSILON);
  });
});
