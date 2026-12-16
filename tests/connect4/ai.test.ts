import { describe, expect, it } from "vitest";
import { createInitialState } from "../../src/games/connect4/board";
import {
  CONNECT4_L2_DEPTH,
  createConnect4AiLevel1,
  createConnect4AiLevel2,
  evaluateConnect4,
} from "../../src/games/connect4/ai";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "../../src/games/connect4/rules";
import type { Connect4Player, Connect4State } from "../../src/games/connect4/types";

const zero = () => 0;

function state(rows: readonly string[], currentPlayer: Connect4Player = "red"): Connect4State {
  return {
    board: rows.map((row) => row.split("").map((cell) => (cell === "R" ? "red" : cell === "B" ? "black" : null))),
    currentPlayer,
    winner: null,
    isDraw: false,
    moveNumber: 1,
  };
}

describe("Connect Four AI", () => {
  it("rejects an empty legal-move list and plays a legal opening move", async () => {
    const opening = createInitialState();
    await expect(createConnect4AiLevel1().selectMove(opening, [])).rejects.toThrow("No legal moves available");
    await expect(createConnect4AiLevel2().selectMove(opening, [])).rejects.toThrow("No legal moves available");

    const legal = getLegalMoves(opening);
    const l1 = await createConnect4AiLevel1({ rng: zero }).selectMove(opening, legal);
    const l2 = await createConnect4AiLevel2({ rng: zero }).selectMove(opening, legal);
    expect(legal).toContainEqual(l1);
    expect(legal).toContainEqual(l2);
    expect(applyMove(opening, l1).board[l1.row][l1.col]).toBe("red");
    expect(applyMove(opening, l2).board[l2.row][l2.col]).toBe("red");
  });

  it("takes an immediate connect-four and blocks the opponent's", async () => {
    const win = state([".......", ".......", ".......", ".......", ".......", "RRR...."]);
    const block = state([".......", ".......", ".......", ".......", ".......", "BBB...."]);
    const winning = { row: 5, col: 3 };
    for (const position of [win, block]) {
      const legal = getLegalMoves(position);
      expect(await createConnect4AiLevel1({ rng: zero }).selectMove(position, legal)).toEqual(winning);
      expect(await createConnect4AiLevel2({ rng: zero }).selectMove(position, legal)).toEqual(winning);
    }
    expect(applyMove(win, winning).winner).toBe("red");
    const blocked = applyMove(block, winning);
    expect(getWinner(blocked)).toBeNull();
    expect(
      getLegalMoves(blocked).some((move) => getWinner(applyMove(blocked, move)) === "black"),
    ).toBe(false);
  });

  it("Level 2 matches unpruned minimax and cuts nodes with alpha-beta", async () => {
    const position = state([".......", ".......", ".......", "..B....", "..R....", "RB....."]);
    const legal = getLegalMoves(position);
    const root = position.currentPlayer;

    function fullScore(current: Connect4State, depth: number): { score: number; nodes: number } {
      let nodes = 0;
      function search(state: Connect4State, remaining: number): number {
        nodes += 1;
        if (remaining === 0 || isGameOver(state)) return evaluateConnect4(state, root);
        const moves = getLegalMoves(state);
        if (moves.length === 0) return evaluateConnect4(state, root);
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
      const result = fullScore(applyMove(position, move), CONNECT4_L2_DEPTH - 1);
      fullNodes += result.nodes;
      if (result.score > best) best = result.score;
    }

    const ai = createConnect4AiLevel2({ rng: zero });
    const chosen = await ai.selectMove(position, legal);
    const chosenScore = fullScore(applyMove(position, chosen), CONNECT4_L2_DEPTH - 1).score;
    expect(chosenScore).toBe(best);
    expect(legal).toContainEqual(chosen);
    expect(ai.nodes).toBeGreaterThan(0);
    expect(ai.nodes).toBeLessThan(fullNodes);
  });
});
