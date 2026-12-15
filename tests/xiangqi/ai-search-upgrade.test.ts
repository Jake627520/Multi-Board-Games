import { describe, expect, it, vi } from "vitest";
import { createSeededRng } from "../../src/core/ai/random";
import { XIANGQI_AI_EPSILON, createXiangqiAiLevel2 } from "../../src/games/xiangqi/ai";
import { createXiangqiEngine } from "../../src/games/xiangqi/engine";
import * as xiangqiRules from "../../src/games/xiangqi/rules";
import type { XiangqiMove, XiangqiState } from "../../src/games/xiangqi/types";
import { createXiangqiAiLevel2Legacy } from "../fixtures/xiangqi-ai-legacy";

async function countedMove(
  select: (state: XiangqiState, legal: XiangqiMove[]) => Promise<XiangqiMove>,
  state: XiangqiState,
  legal: XiangqiMove[]
): Promise<{ move: XiangqiMove; positions: number }> {
  let positions = 0;
  const original = xiangqiRules.applyMoveUnchecked;
  const spy = vi.spyOn(xiangqiRules, "applyMoveUnchecked").mockImplementation((s, m) => {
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

describe("Xiangqi Level 2 search efficiency", () => {
  const engine = createXiangqiEngine();

  it("matches the frozen search and generates fewer opening positions", async () => {
    const opening = engine.createInitialState();
    const legal = engine.getLegalMoves(opening);
    const legacy = createXiangqiAiLevel2Legacy({ rng: () => 0 });
    const upgraded = createXiangqiAiLevel2({ rng: () => 0 });

    const before = await countedMove((s, m) => legacy.selectMove(s, m), opening, legal);
    const after = await countedMove((s, m) => upgraded.selectMove(s, m), opening, legal);

    expect(after.move).toEqual(before.move);
    // Frozen search: 2132 applies. Ordering applies every move to detect check;
    // the old recursion applied again only the moves it actually entered.
    // Reusing those positions measured 1964. A cheaper search may pass; the
    // old double apply must not.
    expect(before.positions).toBe(2132);
    expect(after.positions).toBeGreaterThan(0);
    expect(after.positions).toBeLessThanOrEqual(1964);
  });

  it("does not select a worse move than the frozen search on seeded positions", async () => {
    const legacy = createXiangqiAiLevel2Legacy({ rng: () => 0 });
    const upgraded = createXiangqiAiLevel2({ rng: () => 0 });
    const rng = createSeededRng(7);
    let state = engine.createInitialState();
    const positions: XiangqiState[] = [];
    for (let i = 0; i < 4; i++) {
      if (engine.isGameOver(state)) break;
      const legal = engine.getLegalMoves(state);
      if (!legal.length) break;
      positions.push(state);
      state = engine.applyMove(state, legal[Math.floor(rng() * legal.length)]);
    }

    for (const position of positions) {
      const legal = engine.getLegalMoves(position);
      const oldMove = await legacy.selectMove(position, legal);
      const newMove = await upgraded.selectMove(position, legal);
      expect(newMove).toEqual(oldMove);
      const oldScore = legacy.scoreMove(position, oldMove);
      const newScore = legacy.scoreMove(position, newMove);
      expect(newScore).toBeGreaterThanOrEqual(oldScore - XIANGQI_AI_EPSILON);
    }
  });
});
