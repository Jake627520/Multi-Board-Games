import { describe, expect, it } from "vitest";
import {
  BLACK_HOME,
  CELLS,
  HOLE_COUNT,
  NEIGHBORS,
  RED_HOME,
  cellId,
  createEmptyHoles,
  createInitialState,
  hexDistance,
} from "../../src/games/chinese-checkers/board";
import {
  applyMove,
  getLegalMoves,
  getWinner,
  isGameOver,
} from "../../src/games/chinese-checkers/rules";
import type { CheckersPlayer, CheckersState } from "../../src/games/chinese-checkers/types";

function at(row: number, col: number): number {
  const id = cellId(row, col);
  if (id === null) throw new Error(`no hole at ${row},${col}`);
  return id;
}

function place(entries: readonly (readonly [number, CheckersPlayer])[], currentPlayer: CheckersPlayer = "red"): CheckersState {
  const holes = createEmptyHoles();
  for (const [id, player] of entries) holes[id] = player;
  return { holes, currentPlayer, winner: null, moveNumber: 1 };
}

describe("Chinese Checkers rules", () => {
  it("uses the 121-hole star, ten pieces each, red to move", () => {
    expect(CELLS).toHaveLength(HOLE_COUNT);
    expect(new Set(CELLS.map((cell) => cell.id)).size).toBe(HOLE_COUNT);
    expect(RED_HOME).toHaveLength(10);
    expect(BLACK_HOME).toHaveLength(10);

    let links = 0;
    const tips: number[] = [];
    for (const cell of CELLS) {
      if (NEIGHBORS[cell.id].length === 2) tips.push(cell.id);
      for (const next of NEIGHBORS[cell.id]) {
        expect(NEIGHBORS[next]).toContain(cell.id);
        expect(hexDistance(cell.id, next)).toBe(1);
        links += 1;
      }
    }
    expect(links % 2).toBe(0);
    expect(tips).toHaveLength(6);

    const opening = createInitialState();
    expect(opening.currentPlayer).toBe("red");
    expect(opening.holes.filter((hole) => hole === "red")).toHaveLength(10);
    expect(opening.holes.filter((hole) => hole === "black")).toHaveLength(10);
    expect(isGameOver(opening)).toBe(false);
  });

  it("steps a front piece into the empty centre and rejects occupied or foreign pieces", () => {
    const opening = createInitialState();
    const from = at(13, 0);
    const to = at(12, 4);
    const snapshot = [...opening.holes];
    expect(getLegalMoves(opening)).toContainEqual({ from, to, path: [to] });

    const after = applyMove(opening, { from, to, path: [to] });
    expect(after.holes[from]).toBeNull();
    expect(after.holes[to]).toBe("red");
    expect(after.currentPlayer).toBe("black");
    expect(opening.holes).toEqual(snapshot);

    expect(() => applyMove(opening, { from, to: at(13, 1), path: [at(13, 1)] })).toThrow("Illegal move");
    expect(() => applyMove(opening, { from: at(0, 0), to: at(1, 0), path: [at(1, 0)] })).toThrow("Illegal move");
  });

  it("jumps in a chain, may stop early, and does not revisit the start", () => {
    const start = at(8, 4);
    const mid = at(8, 6);
    const far = at(8, 8);
    const position = place([
      [start, "red"],
      [at(8, 5), "black"],
      [at(8, 7), "black"],
    ]);
    const moves = getLegalMoves(position).filter((move) => move.from === start);
    expect(moves).toContainEqual({ from: start, to: mid, path: [mid] });
    expect(moves).toContainEqual({ from: start, to: far, path: [mid, far] });
    expect(moves.some((move) => move.to === start)).toBe(false);

    const jumped = applyMove(position, { from: start, to: far, path: [mid, far] });
    expect(jumped.holes[start]).toBeNull();
    expect(jumped.holes[far]).toBe("red");
    expect(jumped.holes[at(8, 5)]).toBe("black");
  });

  it("wins by filling the opposite corner and loses when it has no move", () => {
    const holes = createEmptyHoles();
    for (const cell of CELLS) {
      if (cell.row <= 3) holes[cell.id] = "red";
    }
    for (let col = 0; col < 10; col += 1) holes[at(7, col)] = "black";
    const won: CheckersState = { holes, currentPlayer: "black", winner: null, moveNumber: 20 };
    expect(isGameOver(won)).toBe(true);
    expect(getWinner(won)).toBe("red");
    expect(getLegalMoves(won)).toEqual([]);

    const stuck = place(
      [
        [at(0, 0), "red"],
        [at(1, 0), "black"],
        [at(1, 1), "black"],
        [at(2, 0), "black"],
        [at(2, 2), "black"],
      ],
      "red",
    );
    expect(getLegalMoves(stuck)).toEqual([]);
    expect(isGameOver(stuck)).toBe(true);
    expect(getWinner(stuck)).toBe("black");
  });
});
