import { describe, expect, it } from "vitest";
import { createEmptyBoard, createInitialState } from "../../src/games/jungle/board";
import {
  JUNGLE_L2_DEPTH,
  createJungleAiLevel1,
  createJungleAiLevel2,
  evaluateJungle,
} from "../../src/games/jungle/ai";
import { applyMove, getLegalMoves, isGameOver } from "../../src/games/jungle/rules";
import type { JungleState } from "../../src/games/jungle/types";

const zero = () => 0;

function denThreat(): JungleState {
  const board = createEmptyBoard();
  board[1][3] = { player: "red", animal: "dog" };
  board[6][0] = { player: "black", animal: "rat" };
  return { board, currentPlayer: "red", winner: null, moveNumber: 8 };
}

describe("Jungle AI", () => {
  it("rejects an empty list and plays a legal opening move", async () => {
    const opening = createInitialState();
    await expect(createJungleAiLevel1().selectMove(opening, [])).rejects.toThrow("No legal moves available");
    await expect(createJungleAiLevel2().selectMove(opening, [])).rejects.toThrow("No legal moves available");
    const legal = getLegalMoves(opening);
    const l1 = await createJungleAiLevel1({ rng: zero }).selectMove(opening, legal);
    const l2 = await createJungleAiLevel2({ rng: zero }).selectMove(opening, legal);
    expect(legal).toContainEqual(l1);
    expect(legal).toContainEqual(l2);
    expect(() => applyMove(opening, l1)).not.toThrow();
    expect(() => applyMove(opening, l2)).not.toThrow();
  });

  it("enters the opponent den when that square is open", async () => {
    const position = denThreat();
    const legal = getLegalMoves(position);
    const den = { from: { row: 1, col: 3 }, to: { row: 0, col: 3 } };
    expect(legal).toContainEqual(den);
    expect(await createJungleAiLevel1({ rng: zero }).selectMove(position, legal)).toEqual(den);
    expect(await createJungleAiLevel2({ rng: zero }).selectMove(position, legal)).toEqual(den);
    expect(applyMove(position, den).winner).toBe("red");
  });

  it("Level 2 matches unpruned minimax and prunes", async () => {
    const position = createInitialState();
    const legal = getLegalMoves(position);
    const root = position.currentPlayer;

    function fullScore(current: JungleState, depth: number): { score: number; nodes: number } {
      let nodes = 0;
      function search(state: JungleState, remaining: number): number {
        nodes += 1;
        if (remaining === 0 || isGameOver(state)) return evaluateJungle(state, root);
        const moves = getLegalMoves(state);
        if (moves.length === 0) return evaluateJungle(state, root);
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
      const result = fullScore(applyMove(position, move), JUNGLE_L2_DEPTH - 1);
      fullNodes += result.nodes;
      if (result.score > best) best = result.score;
    }

    const ai = createJungleAiLevel2({ rng: zero });
    const chosen = await ai.selectMove(position, legal);
    expect(fullScore(applyMove(position, chosen), JUNGLE_L2_DEPTH - 1).score).toBe(best);
    expect(legal).toContainEqual(chosen);
    expect(ai.nodes).toBeGreaterThan(0);
    expect(ai.nodes).toBeLessThan(fullNodes);
  });
});
