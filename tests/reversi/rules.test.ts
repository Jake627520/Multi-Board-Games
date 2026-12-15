import { describe, expect, it } from "vitest";
import { createInitialState } from "../../src/games/reversi/board";
import {
  applyMove,
  countDiscs,
  getLegalMoves,
  getWinner,
  isGameOver,
} from "../../src/games/reversi/rules";
import type { ReversiState } from "../../src/games/reversi/types";
import { boardFrom } from "./fixtures";

function state(
  rows: readonly string[],
  currentPlayer: ReversiState["currentPlayer"] = "black",
): ReversiState {
  return {
    board: boardFrom(rows),
    currentPlayer,
    winner: null,
    isDraw: false,
    moveNumber: 1,
  };
}

describe("Reversi rules", () => {
  it("starts from the standard opening with black to move", () => {
    const s = createInitialState();
    expect(s.board).toHaveLength(8);
    expect(s.board.every((row) => row.length === 8)).toBe(true);
    expect(s.currentPlayer).toBe("black");
    expect(s.winner).toBeNull();
    expect(s.isDraw).toBe(false);
    expect(s.moveNumber).toBe(1);
    expect(isGameOver(s)).toBe(false);

    expect(s.board[3][3]).toBe("white"); // d4
    expect(s.board[3][4]).toBe("black"); // e4
    expect(s.board[4][3]).toBe("black"); // d5
    expect(s.board[4][4]).toBe("white"); // e5
    expect(countDiscs(s.board)).toEqual({ black: 2, white: 2 });

    const empties = s.board.flat().filter((cell) => cell === null);
    expect(empties).toHaveLength(60);
  });

  it("lists the four opening placements and flips d4 when black plays c4", () => {
    const before = createInitialState();
    const beforeBoard = before.board.map((row) => [...row]);

    expect(getLegalMoves(before)).toEqual([
      { type: "place", row: 2, col: 3 }, // d3
      { type: "place", row: 3, col: 2 }, // c4
      { type: "place", row: 4, col: 5 }, // f5
      { type: "place", row: 5, col: 4 }, // e6
    ]);

    const after = applyMove(before, { type: "place", row: 3, col: 2 });
    expect(after.board[3][2]).toBe("black");
    expect(after.board[3][3]).toBe("black");
    expect(after.board[3][4]).toBe("black");
    expect(after.board[4][3]).toBe("black");
    expect(after.board[4][4]).toBe("white");
    expect(after.currentPlayer).toBe("white");
    expect(after.moveNumber).toBe(2);
    expect(countDiscs(after.board)).toEqual({ black: 4, white: 1 });
    expect(isGameOver(after)).toBe(false);

    expect(before.board).toEqual(beforeBoard);
    expect(before.currentPlayer).toBe("black");
  });

  it("flips every bracketed direction and does not flip past an own disc", () => {
    const fourWays = state([
      "........",
      "........",
      "..B.....",
      "..W.....",
      "BW.WB...",
      "..W.....",
      "..B.....",
      "........",
    ]);
    expect(getLegalMoves(fourWays)).toEqual([{ type: "place", row: 4, col: 2 }]);
    const flipped = applyMove(fourWays, { type: "place", row: 4, col: 2 });
    expect(flipped.board[3][2]).toBe("black");
    expect(flipped.board[5][2]).toBe("black");
    expect(flipped.board[4][1]).toBe("black");
    expect(flipped.board[4][3]).toBe("black");
    expect(flipped.board[4][2]).toBe("black");

    const diagonal = state([
      "B.......",
      ".W......",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    const afterDiagonal = applyMove(diagonal, { type: "place", row: 2, col: 2 });
    expect(afterDiagonal.board[1][1]).toBe("black");
    expect(afterDiagonal.board[2][2]).toBe("black");
    expect(afterDiagonal.board[0][0]).toBe("black");

    const blocked = state([
      "BBW.....",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    const afterBlocked = applyMove(blocked, { type: "place", row: 0, col: 3 });
    expect(afterBlocked.board[0][2]).toBe("black");
    expect(afterBlocked.board[0][0]).toBe("black");
    expect(afterBlocked.board[0][1]).toBe("black");
    expect(afterBlocked.board[0][3]).toBe("black");
  });

  it("rejects occupied squares, out-of-range squares, placements that flip nothing, and a pass that is not forced", () => {
    const opening = createInitialState();
    const snapshot = opening.board.map((row) => [...row]);

    expect(() => applyMove(opening, { type: "place", row: 3, col: 3 })).toThrow(/Illegal move/);
    expect(() => applyMove(opening, { type: "place", row: -1, col: 0 })).toThrow(/Illegal move/);
    expect(() => applyMove(opening, { type: "place", row: 0, col: 8 })).toThrow(/Illegal move/);
    expect(() => applyMove(opening, { type: "place", row: 0, col: 0 })).toThrow(/Illegal move/);
    expect(() => applyMove(opening, { type: "pass" })).toThrow(/Illegal move/);
    expect(opening.board).toEqual(snapshot);
  });

  it("passes the turn when the side to move has no placement and the opponent does", () => {
    const rows = [
      "WWWWWWWW",
      "B.......",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ];
    const stuck = state(rows, "black");
    expect(getLegalMoves(stuck)).toEqual([{ type: "pass" }]);
    expect(isGameOver(stuck)).toBe(false);

    const passed = applyMove(stuck, { type: "pass" });
    expect(passed.board).toEqual(boardFrom(rows));
    expect(passed.currentPlayer).toBe("white");
    expect(passed.moveNumber).toBe(2);
    expect(getLegalMoves(passed)).toEqual([{ type: "place", row: 2, col: 0 }]);

    const whitePlayed = applyMove(passed, { type: "place", row: 2, col: 0 });
    expect(whitePlayed.board[2][0]).toBe("white");
    expect(whitePlayed.board[1][0]).toBe("white");
    expect(whitePlayed.currentPlayer).toBe("black");
  });

  it("ends on disc count when neither side can move, including a non-full board and a draw", () => {
    const whiteWins = state([
      "BWWWWWWW",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    expect(getLegalMoves(whiteWins)).toEqual([]);
    expect(isGameOver(whiteWins)).toBe(true);
    expect(countDiscs(whiteWins.board)).toEqual({ black: 1, white: 7 });
    expect(getWinner(whiteWins)).toBe("white");
    expect(() => applyMove(whiteWins, { type: "pass" })).toThrow(/Illegal move/);

    const sweep = state([
      "BWWWWWW.",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ]);
    expect(getLegalMoves(sweep)).toEqual([{ type: "place", row: 0, col: 7 }]);
    const swept = applyMove(sweep, { type: "place", row: 0, col: 7 });
    expect(swept.board[0].every((cell) => cell === "black")).toBe(true);
    expect(countDiscs(swept.board)).toEqual({ black: 8, white: 0 });
    expect(isGameOver(swept)).toBe(true);
    expect(getWinner(swept)).toBe("black");
    expect(swept.isDraw).toBe(false);
    expect(swept.winner).toBe("black");

    const drawRows = [
      "BBBBBBBB",
      "BBBBBBBB",
      "BBBBBBBB",
      "BBBBBBBB",
      "WWWWWWWW",
      "WWWWWWWW",
      "WWWWWWWW",
      "WWWWWWWW",
    ];
    const draw = state(drawRows);
    expect(isGameOver(draw)).toBe(true);
    expect(getLegalMoves(draw)).toEqual([]);
    expect(countDiscs(draw.board)).toEqual({ black: 32, white: 32 });
    expect(getWinner(draw)).toBeNull();
  });
});
