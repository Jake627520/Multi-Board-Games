import { describe, expect, it } from "vitest";
import { createEmptyBoard, createInitialState } from "../../src/games/jungle/board";
import {
  applyMove,
  getLegalMoves,
  getWinner,
  isGameOver,
} from "../../src/games/jungle/rules";
import type { JungleAnimal, JunglePiece, JunglePlayer, JungleState } from "../../src/games/jungle/types";

function piece(player: JunglePlayer, animal: JungleAnimal): JunglePiece {
  return { player, animal };
}

function boardFrom(rows: readonly string[], currentPlayer: JunglePlayer = "red"): JungleState {
  const code: Record<string, JunglePiece> = {
    R: piece("red", "rat"),
    C: piece("red", "cat"),
    D: piece("red", "dog"),
    W: piece("red", "wolf"),
    P: piece("red", "leopard"),
    T: piece("red", "tiger"),
    L: piece("red", "lion"),
    E: piece("red", "elephant"),
    r: piece("black", "rat"),
    c: piece("black", "cat"),
    d: piece("black", "dog"),
    w: piece("black", "wolf"),
    p: piece("black", "leopard"),
    t: piece("black", "tiger"),
    l: piece("black", "lion"),
    e: piece("black", "elephant"),
  };
  if (rows.length !== 9 || rows.some((row) => row.length !== 7)) {
    throw new Error("jungle fixture must be 9×7");
  }
  const board = createEmptyBoard();
  rows.forEach((row, r) => {
    row.split("").forEach((cell, c) => {
      if (cell !== ".") board[r][c] = code[cell] ?? null;
    });
  });
  return { board, currentPlayer, winner: null, moveNumber: 1 };
}

function hasMove(state: JungleState, fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
  return getLegalMoves(state).some(
    (move) => move.from.row === fromRow && move.from.col === fromCol && move.to.row === toRow && move.to.col === toCol,
  );
}

describe("Jungle rules", () => {
  it("starts from the mirrored 7×9 setup with black to move", () => {
    const opening = createInitialState();
    expect(opening.board).toHaveLength(9);
    expect(opening.board.every((row) => row.length === 7)).toBe(true);
    expect(opening.currentPlayer).toBe("black");
    expect(opening.board[0][0]?.animal).toBe("tiger");
    expect(opening.board[0][6]?.animal).toBe("lion");
    expect(opening.board[0][3]).toBeNull();
    expect(opening.board[2][0]?.animal).toBe("elephant");
    expect(opening.board[2][6]?.animal).toBe("rat");
    expect(opening.board[8][0]?.animal).toBe("lion");
    expect(opening.board[8][6]?.animal).toBe("tiger");
    expect(opening.board[6][0]?.animal).toBe("rat");
    expect(opening.board[6][6]?.animal).toBe("elephant");
    expect(isGameOver(opening)).toBe(false);
    expect(hasMove(opening, 0, 0, 1, 0)).toBe(true);
  });

  it("lets the rat capture the elephant from land, and not from water", () => {
    const land = boardFrom([
      "Re.....",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
    ]);
    expect(hasMove(land, 0, 0, 0, 1)).toBe(true);
    const captured = applyMove(land, { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } });
    expect(captured.board[0][1]?.animal).toBe("rat");
    expect(captured.board[0][1]?.player).toBe("red");
    expect(captured.board[0][0]).toBeNull();

    const water = boardFrom([
      ".......",
      ".......",
      ".......",
      "eR.....",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
    ]);
    expect(hasMove(water, 3, 1, 3, 0)).toBe(false);
    expect(hasMove(water, 3, 1, 2, 1)).toBe(true);
  });

  it("stops the elephant capturing an untrapped rat, including into or out of the river", () => {
    const land = boardFrom(
      [
        ".......",
        ".......",
        ".......",
        ".......",
        "eR.....",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(land, 4, 0, 4, 1)).toBe(false);

    const bank = boardFrom(
      [
        ".......",
        ".......",
        ".e.....",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(bank, 2, 1, 3, 1)).toBe(false);
    expect(hasMove(bank, 2, 1, 2, 0)).toBe(true);
  });

  it("lets lions and tigers leap a clear river and stops the leap when a rat is in it", () => {
    const vertical = boardFrom(
      [
        ".......",
        ".......",
        ".l.....",
        ".......",
        ".......",
        ".......",
        ".D.....",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(vertical, 2, 1, 6, 1)).toBe(true);
    expect(hasMove(vertical, 2, 1, 3, 1)).toBe(false);
    const jumped = applyMove(vertical, { from: { row: 2, col: 1 }, to: { row: 6, col: 1 } });
    expect(jumped.board[6][1]?.animal).toBe("lion");
    expect(jumped.board[2][1]).toBeNull();

    const blocked = boardFrom(
      [
        ".......",
        ".......",
        ".t.....",
        ".......",
        ".r.....",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(blocked, 2, 1, 6, 1)).toBe(false);

    const across = boardFrom(
      [
        ".......",
        ".......",
        ".......",
        "t.....D",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(across, 3, 0, 3, 3)).toBe(true);
    const landed = applyMove(across, { from: { row: 3, col: 0 }, to: { row: 3, col: 3 } });
    expect(landed.board[3][3]?.animal).toBe("tiger");
  });

  it("weakens a piece in an enemy trap, leaves own traps at full rank, and wins by entering the den", () => {
    const trapped = boardFrom([
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".De....",
    ]);
    expect(hasMove(trapped, 8, 1, 8, 2)).toBe(true);
    const eaten = applyMove(trapped, { from: { row: 8, col: 1 }, to: { row: 8, col: 2 } });
    expect(eaten.board[8][2]?.animal).toBe("dog");

    const ownTrap = boardFrom(
      [
        ".De....",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "red",
    );
    expect(hasMove(ownTrap, 0, 1, 0, 2)).toBe(false);

    const den = boardFrom([
      ".......",
      "...D...",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
    ]);
    expect(hasMove(den, 1, 3, 0, 3)).toBe(true);
    const before = den.board.map((row) => [...row]);
    const won = applyMove(den, { from: { row: 1, col: 3 }, to: { row: 0, col: 3 } });
    expect(won.winner).toBe("red");
    expect(isGameOver(won)).toBe(true);
    expect(getWinner(won)).toBe("red");
    expect(getLegalMoves(won)).toEqual([]);
    expect(den.board).toEqual(before);

    const ownDen = boardFrom(
      [
        "..l....",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(hasMove(ownDen, 0, 2, 0, 3)).toBe(false);
  });

  it("lets equal ranks capture and makes a side with no move lose", () => {
    const dogs = boardFrom([
      "Dd.....",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
      ".......",
    ]);
    expect(hasMove(dogs, 0, 0, 0, 1)).toBe(true);

    const empty = boardFrom(
      [
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
      ],
      "black",
    );
    expect(getLegalMoves(empty)).toEqual([]);
    expect(isGameOver(empty)).toBe(true);
    expect(getWinner(empty)).toBe("red");
  });
});
