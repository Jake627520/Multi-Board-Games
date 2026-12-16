import { describe, expect, it } from "vitest";
import { COLS, ROWS, createInitialState } from "../../src/games/connect4/board";
import {
  applyMove,
  findWinner,
  getLegalMoves,
  getWinner,
  isBoardFull,
  isDraw,
  isGameOver,
  landingRow,
} from "../../src/games/connect4/rules";
import type { Connect4Player, Connect4State } from "../../src/games/connect4/types";

function state(
  rows: readonly string[],
  currentPlayer: Connect4Player = "red",
): Connect4State {
  const board = rows.map((row) =>
    row.split("").map((cell) => (cell === "R" ? "red" : cell === "B" ? "black" : null) as Connect4Player | null),
  );
  return { board, currentPlayer, winner: null, isDraw: false, moveNumber: 1 };
}

describe("Connect Four rules", () => {
  it("starts on an empty 7×6 board with red to move", () => {
    const opening = createInitialState();
    expect(opening.board).toHaveLength(ROWS);
    expect(opening.board.every((row) => row.length === COLS)).toBe(true);
    expect(opening.board.flat().every((cell) => cell === null)).toBe(true);
    expect(opening.currentPlayer).toBe("red");
    expect(isGameOver(opening)).toBe(false);
    expect(getLegalMoves(opening).map((move) => move.col)).toEqual([3, 2, 4, 1, 5, 0, 6]);
    expect(getLegalMoves(opening).every((move) => move.row === 5)).toBe(true);
  });

  it("drops to the lowest empty cell and stacks in that column", () => {
    const before = createInitialState();
    const snapshot = before.board.map((row) => [...row]);
    const after = applyMove(before, { row: 5, col: 3 });
    expect(after.board[5][3]).toBe("red");
    expect(after.board[4][3]).toBeNull();
    expect(after.currentPlayer).toBe("black");
    expect(before.board).toEqual(snapshot);

    const stacked = applyMove(after, { row: 4, col: 3 });
    expect(stacked.board[4][3]).toBe("black");
    expect(stacked.board[5][3]).toBe("red");
    expect(landingRow(stacked.board, 3)).toBe(3);
  });

  it("rejects a full column, a floating row, an out-of-range column, and a move after the game ends", () => {
    const almost = state([".......", ".......", ".......", "R......", "B......", "R......"]);
    expect(landingRow(almost.board, 0)).toBe(2);
    expect(() => applyMove(almost, { row: 1, col: 0 })).toThrow("Illegal move");
    expect(() => applyMove(almost, { row: 5, col: 0 })).toThrow("Illegal move");
    expect(() => applyMove(almost, { row: 5, col: 7 })).toThrow("Illegal move");

    const fullColumn = state(["R......", "B......", "R......", "B......", "R......", "B......"], "red");
    expect(getLegalMoves(fullColumn).some((move) => move.col === 0)).toBe(false);
    expect(() => applyMove(fullColumn, { row: 0, col: 0 })).toThrow("Illegal move");

    let won = state([".......", ".......", ".......", ".......", ".......", "RRR...."]);
    won = applyMove(won, { row: 5, col: 3 });
    expect(isGameOver(won)).toBe(true);
    expect(() => applyMove(won, { row: 5, col: 4 })).toThrow("Illegal move");
  });

  it("wins horizontally, vertically, and on both diagonals", () => {
    const horizontal = applyMove(
      state([".......", ".......", ".......", ".......", ".......", "RRR...."]),
      { row: 5, col: 3 },
    );
    expect(getWinner(horizontal)).toBe("red");
    expect(isDraw(horizontal)).toBe(false);

    const vertical = applyMove(
      state([".......", ".......", "..R....", "..R....", "..R....", "..B...."]),
      { row: 1, col: 2 },
    );
    expect(getWinner(vertical)).toBe("red");

    const diagonal = applyMove(
      state([".......", ".......", ".......", "..RB...", ".RBB...", "RBBB..."]),
      { row: 2, col: 3 },
    );
    expect(findWinner(diagonal.board)).toBe("red");

    const otherDiagonal = applyMove(
      state([".......", ".......", ".......", "BR.....", "BBR....", "BBBR..."]),
      { row: 2, col: 0 },
    );
    expect(getWinner(otherDiagonal)).toBe("red");
  });

  it("draws when the board is full and nobody has four", () => {
    const drawn = state([
      "BRBBBRR",
      "RRBRRBB",
      "BBRRBBB",
      "RRBRRRB",
      "BRBBBRR",
      "RRBRRBB",
    ]);
    expect(isBoardFull(drawn.board)).toBe(true);
    expect(findWinner(drawn.board)).toBeNull();
    expect(isGameOver(drawn)).toBe(true);
    expect(getWinner(drawn)).toBeNull();
    expect(isDraw(drawn)).toBe(true);
    expect(getLegalMoves(drawn)).toEqual([]);
  });
});
