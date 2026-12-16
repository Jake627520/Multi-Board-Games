import { describe, expect, it } from "vitest";
import {
  CELLS,
  RED_GOAL,
  cellId,
  createEmptyHoles,
  createInitialState,
} from "../../src/games/chinese-checkers/board";
import {
  CHECKERS_L2_DEPTH,
  createChineseCheckersAiLevel1,
  createChineseCheckersAiLevel2,
  evaluateCheckers,
} from "../../src/games/chinese-checkers/ai";
import { applyMove, getLegalMoves, isGameOver } from "../../src/games/chinese-checkers/rules";
import type { CheckersState } from "../../src/games/chinese-checkers/types";

const zero = () => 0;

function winningStep(): CheckersState {
  const holes = createEmptyHoles();
  const emptyGoal = cellId(3, 0)!;
  for (const id of RED_GOAL) {
    if (id !== emptyGoal) holes[id] = "red";
  }
  holes[cellId(4, 4)!] = "red";
  for (const cell of CELLS) {
    if (cell.row === 7) holes[cell.id] = "black";
  }
  return { holes, currentPlayer: "red", winner: null, moveNumber: 30 };
}

describe("Chinese Checkers AI", () => {
  it("rejects an empty list and plays a legal opening move", async () => {
    const opening = createInitialState();
    await expect(createChineseCheckersAiLevel1().selectMove(opening, [])).rejects.toThrow(
      "No legal moves available",
    );
    await expect(createChineseCheckersAiLevel2().selectMove(opening, [])).rejects.toThrow(
      "No legal moves available",
    );
    const legal = getLegalMoves(opening);
    const l1 = await createChineseCheckersAiLevel1({ rng: zero }).selectMove(opening, legal);
    const l2 = await createChineseCheckersAiLevel2({ rng: zero }).selectMove(opening, legal);
    expect(legal).toContainEqual(l1);
    expect(legal).toContainEqual(l2);
  });

  it("steps into the last goal hole", async () => {
    const position = winningStep();
    const legal = getLegalMoves(position);
    const from = cellId(4, 4)!;
    const to = cellId(3, 0)!;
    const win = legal.find((move) => move.from === from && move.to === to);
    expect(win).toBeDefined();
    expect(applyMove(position, win!).winner).toBe("red");
    expect(await createChineseCheckersAiLevel1({ rng: zero }).selectMove(position, legal)).toEqual(win);
    expect(await createChineseCheckersAiLevel2({ rng: zero }).selectMove(position, legal)).toEqual(win);
  });

  it("Level 2 matches unpruned minimax", async () => {
    const position = winningStep();
    const legal = getLegalMoves(position);
    const root = position.currentPlayer;

    function fullScore(current: CheckersState, depth: number): number {
      if (depth === 0 || isGameOver(current)) return evaluateCheckers(current, root);
      const moves = getLegalMoves(current);
      if (moves.length === 0) return evaluateCheckers(current, root);
      const maximizing = current.currentPlayer === root;
      let value = maximizing ? -Infinity : Infinity;
      for (const move of moves) {
        const score = fullScore(applyMove(current, move), depth - 1);
        value = maximizing ? Math.max(value, score) : Math.min(value, score);
      }
      return value;
    }

    let best = -Infinity;
    for (const move of legal) {
      best = Math.max(best, fullScore(applyMove(position, move), CHECKERS_L2_DEPTH - 1));
    }
    const ai = createChineseCheckersAiLevel2({ rng: zero });
    const chosen = await ai.selectMove(position, legal);
    expect(fullScore(applyMove(position, chosen), CHECKERS_L2_DEPTH - 1)).toBe(best);
    expect(legal).toContainEqual(chosen);
    expect(ai.nodes).toBeGreaterThan(0);
  });
});
