import { describe, expect, it, vi } from "vitest";
import { attackedAt, createBanqiAiLevel1, createBanqiAiLevel2 } from "../../src/games/banqi/ai";
import * as determinizeModule from "../../src/games/banqi/determinize";
import { emptyBoard } from "../../src/games/banqi/board";
import { getLegalMoves } from "../../src/games/banqi/rules";
import type { BanqiPiece, BanqiState, BanqiViewPiece } from "../../src/games/banqi/types";

function revealed(
  player: "red" | "black",
  type: BanqiPiece["type"],
  rank: number
): BanqiPiece {
  return { id: `${player}-${type}`, player, type, rank, isRevealed: true };
}

function boardWith(pieces: Record<string, BanqiViewPiece | null>): BanqiState["board"] {
  const board = emptyBoard();
  for (const [key, piece] of Object.entries(pieces)) {
    const [row, col] = key.split(",").map(Number);
    board[row][col] = piece as BanqiPiece;
  }
  return board;
}

/** Throws if the AI reads a hidden piece's identity. Location and isRevealed stay public. */
function sealedHidden(id: string): BanqiViewPiece {
  return new Proxy(
    { id, isRevealed: false as const },
    {
      get(target, prop, receiver) {
        if (prop === "player" || prop === "type" || prop === "rank") {
          throw new Error(`hidden identity leaked: ${String(prop)}`);
        }
        return Reflect.get(target, prop, receiver);
      },
    }
  ) as BanqiViewPiece;
}

describe("Banqi cannon jumps use only public information", () => {
  it("attacks through a face-down screen and does not read that screen", () => {
    const board = boardWith({
      "1,0": revealed("red", "soldier", 1),
      "2,0": sealedHidden("screen"),
      "3,0": revealed("black", "cannon", 2),
    });
    expect(attackedAt(board, 1, 0)).toBe(true);
  });

  it("still does not treat an adjacent cannon as an attacker", () => {
    const board = boardWith({
      "1,1": revealed("red", "soldier", 1),
      "1,2": revealed("black", "cannon", 2),
    });
    expect(attackedAt(board, 1, 1)).toBe(false);
  });

  it("Level 2 does not step onto the cannon line when a safe escape exists", async () => {
    // Soldier on (1,1) is attacked by the horse on (1,2).
    // (1,0) is on the cannon's jump line: the screen is a revealed general,
    // which cannot capture a soldier by itself, and the cannon sits on (3,0).
    // No face-down piece, so a flip cannot outscore the escape. rng 0 keeps
    // the first best move, which is (1,0) until the cannon jump is scored.
    const board = boardWith({
      "1,1": revealed("red", "soldier", 1),
      "1,2": revealed("black", "horse", 3),
      "2,0": revealed("black", "general", 7),
      "3,0": revealed("black", "cannon", 2),
    });
    const state: BanqiState = {
      board: board as BanqiState["board"],
      currentPlayer: "red",
      player1Color: "red",
      winner: null,
      moveNumber: 8,
    };
    const move = await createBanqiAiLevel2({ rng: () => 0 }).selectMove(state, getLegalMoves(state));
    expect(move.type).toBe("move");
    if (move.type === "move") {
      expect(move.to).not.toEqual({ row: 1, col: 0 });
    }
  });
});

describe("Banqi Level 1 determinization samples", () => {
  it("averages four determinizations per move", async () => {
    const board = emptyBoard();
    const pieces = [
      revealed("red", "general", 7),
      revealed("black", "soldier", 1),
    ];
    board[0][0] = pieces[0];
    board[0][1] = pieces[1];
    board[1][1] = sealedHidden("h1") as BanqiPiece;
    board[2][2] = sealedHidden("h2") as BanqiPiece;
    const state: BanqiState = {
      board,
      currentPlayer: "red",
      player1Color: "red",
      winner: null,
      moveNumber: 4,
    };
    const spy = vi.spyOn(determinizeModule, "determinize");
    try {
      const move = await createBanqiAiLevel1({ seed: 4 }).selectMove(state, getLegalMoves(state));
      expect(move.type === "move" || move.type === "flip").toBe(true);
      expect(spy).toHaveBeenCalledTimes(4);
    } finally {
      spy.mockRestore();
    }
  });
});
