import { describe, expect, it } from "vitest";
import { applyMove, getLegalMoves, isGameOver } from "../../src/games/reversi/rules";
import { createInitialState } from "../../src/games/reversi/board";
import {
  createReversiAiLevel1,
  createReversiAiLevel2,
  evaluateReversi,
  REVERSI_L2_DEPTH,
} from "../../src/games/reversi/ai";
import type { ReversiState } from "../../src/games/reversi/types";
import { boardFrom } from "./fixtures";

const zero = () => 0;

function state(rows: readonly string[]): ReversiState {
  return {
    board: boardFrom(rows),
    currentPlayer: "black",
    winner: null,
    isDraw: false,
    moveNumber: 1,
  };
}

describe("Reversi AI", () => {
  it("rejects an empty legal-move list", async () => {
    const opening = createInitialState();
    await expect(createReversiAiLevel1().selectMove(opening, [])).rejects.toThrow(
      "No legal moves available",
    );
    await expect(createReversiAiLevel2().selectMove(opening, [])).rejects.toThrow(
      "No legal moves available",
    );
  });

  it("plays one of the four opening moves, stably the first when rng is 0", async () => {
    const opening = createInitialState();
    const legal = getLegalMoves(opening);
    const l1 = await createReversiAiLevel1({ rng: zero }).selectMove(opening, legal);
    const l2 = await createReversiAiLevel2({ rng: zero }).selectMove(opening, legal);
    expect(legal).toContainEqual(l1);
    expect(legal).toContainEqual(l2);
    expect(l1).toEqual({ type: "place", row: 2, col: 3 });
    expect(l2).toEqual({ type: "place", row: 2, col: 3 });
  });

  it("prefers a corner capture over a weaker non-corner capture", async () => {
    const position = state([
      ".WB.....",
      "........",
      "........",
      "...WB...",
      "........",
      "........",
      "........",
      "........",
    ]);
    const legal = getLegalMoves(position);
    expect(legal).toEqual([
      { type: "place", row: 0, col: 0 },
      { type: "place", row: 3, col: 2 },
    ]);

    const corner = { type: "place" as const, row: 0, col: 0 };
    expect(await createReversiAiLevel1({ rng: zero }).selectMove(position, legal)).toEqual(corner);
    expect(await createReversiAiLevel2({ rng: zero }).selectMove(position, legal)).toEqual(corner);

    const after = applyMove(position, corner);
    expect(after.board[0][0]).toBe("black");
    expect(after.board[0][1]).toBe("black");
  });

  it("passes when that is the only legal move", async () => {
    const position = state([
      "WWWWWWWW",
      "B.......",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    const legal = getLegalMoves(position);
    expect(legal).toEqual([{ type: "pass" }]);
    expect(await createReversiAiLevel1({ rng: zero }).selectMove(position, legal)).toEqual({
      type: "pass",
    });
    expect(await createReversiAiLevel2({ rng: zero }).selectMove(position, legal)).toEqual({
      type: "pass",
    });
  });

  it("Level 2 matches unpruned minimax and cuts nodes with alpha-beta", async () => {
    const opening = createInitialState();
    const legal = getLegalMoves(opening);
    const root = opening.currentPlayer;

    function fullScore(current: ReversiState, depth: number): { score: number; nodes: number } {
      let nodes = 0;
      function search(state: ReversiState, remaining: number): number {
        nodes += 1;
        if (remaining === 0 || isGameOver(state)) return evaluateReversi(state, root);
        const moves = getLegalMoves(state);
        if (moves.length === 0) return evaluateReversi(state, root);
        const maximizing = state.currentPlayer === root;
        let value = maximizing ? -Infinity : Infinity;
        for (const move of moves) {
          const score = search(applyMove(state, move), remaining - 1);
          value = maximizing ? Math.max(value, score) : Math.min(value, score);
        }
        return value;
      }
      return { score: search(current, depth), nodes };
    }

    let best = -Infinity;
    let fullNodes = 0;
    for (const move of legal) {
      const result = fullScore(applyMove(opening, move), REVERSI_L2_DEPTH - 1);
      fullNodes += result.nodes;
      if (result.score > best) best = result.score;
    }

    const ai = createReversiAiLevel2({ rng: zero });
    const chosen = await ai.selectMove(opening, legal);
    const chosenScore = fullScore(applyMove(opening, chosen), REVERSI_L2_DEPTH - 1).score;
    expect(chosenScore).toBe(best);
    expect(ai.nodes).toBeGreaterThan(0);
    expect(ai.nodes).toBeLessThan(fullNodes);
  });
});
