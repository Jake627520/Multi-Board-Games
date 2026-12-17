import { describe, expect, it } from "vitest";
import { createGoAiLevel1, createGoAiLevel2, GO_NODE_CAP } from "../../src/games/go/ai";
import { createGoEngine } from "../../src/games/go/engine";
import { applyMove, boardKey, createInitialState, getLegalMoves, sameGoMove, scorePosition } from "../../src/games/go/rules";
import { deserializeGoState, serializeGoState } from "../../src/games/go/serialization";
import type { GoColor, GoState } from "../../src/games/go/types";
import { GO_SIZE } from "../../src/games/go/types";

function fill(cells: Record<string, GoColor>, rest: GoColor | null = null): GoState {
  const board = Array.from({ length: GO_SIZE }, () => Array.from({ length: GO_SIZE }, () => rest));
  for (const [square, color] of Object.entries(cells)) {
    const col = square.charCodeAt(0) - 97;
    const row = Number(square.slice(1)) - 1;
    board[row][col] = color;
  }
  const state = createInitialState();
  return { ...state, board, seen: [boardKey(board)] };
}

describe("go 9x9", () => {
  it("captures, rejects suicide, and rejects immediate ko by positional superko", () => {
    const surrounded = fill({
      b2: "white",
      b1: "black",
      a2: "black",
      b3: "black",
      c1: "black",
      c3: "black",
      d2: "black",
    });
    const before = { ...surrounded, currentPlayer: "black" as const };
    expect(before.board[1][1]).toBe("white");
    const capturing = { type: "play" as const, row: 1, col: 2 };
    expect(getLegalMoves(before).some((move) => sameGoMove(move, capturing))).toBe(true);
    const captured = applyMove(before, capturing);
    expect(captured.board[1][1]).toBeNull();
    expect(captured.board[1][2]).toBe("black");
    const recapture = { type: "play" as const, row: 1, col: 1 };
    expect(getLegalMoves(captured).some((move) => sameGoMove(move, recapture))).toBe(false);

    const suicide = fill({ b1: "white", a2: "white" });
    const attempt = { ...suicide, currentPlayer: "black" as const };
    expect(getLegalMoves(attempt).some((move) => move.type === "play" && move.row === 0 && move.col === 0)).toBe(false);
  });

  it("scores Chinese area after two passes, with 7.5 komi, and forbids an older position", () => {
    let state = createInitialState();
    state = applyMove(state, { type: "pass" });
    state = applyMove(state, { type: "pass" });
    expect(state.phase).toBe("over");
    expect(state.score?.komi).toBe(7.5);
    expect(state.score?.black).toBe(0);
    expect(state.winner).toBe("white");
    const territory = Array.from({ length: GO_SIZE }, () => Array.from({ length: GO_SIZE }, () => null as GoColor | null));
    for (let col = 0; col < GO_SIZE; col += 1) territory[0][col] = "black";
    expect(scorePosition(territory).black).toBe(81);

    const replay = createInitialState();
    const played = applyMove(replay, { type: "play", row: 4, col: 4 });
    const remembered = { ...replay, seen: [...replay.seen, played.seen[played.seen.length - 1] ?? ""] };
    expect(getLegalMoves(remembered).some((move) => move.type === "play" && move.row === 4 && move.col === 4)).toBe(false);
    expect(serializeGoState(deserializeGoState(serializeGoState(played))).length).toBeGreaterThan(10);
    expect(() => deserializeGoState("x".repeat(100_001))).toThrow();
  });

  it("AI stays legal and inside the node cap", async () => {
    const state = createInitialState();
    const legal = getLegalMoves(state);
    const level1 = createGoAiLevel1({ seed: 3 });
    const level2 = createGoAiLevel2({ seed: 4 });
    const first = await level1.selectMove(state, legal);
    const second = await level2.selectMove(state, legal);
    expect(legal.some((move) => sameGoMove(move, first))).toBe(true);
    expect(legal.some((move) => sameGoMove(move, second))).toBe(true);
    expect(level2.nodes).toBeLessThanOrEqual(GO_NODE_CAP + legal.length);
    expect(createGoEngine().id).toBe("go");
  });
});
