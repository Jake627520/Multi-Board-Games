import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/core/game/session";
import { SaveManager } from "../../src/core/persistence/save-manager";
import { createChessAiLevel1, createChessAiLevel2, CHESS_NODE_CAP } from "../../src/games/chess/ai";
import { createChessEngine } from "../../src/games/chess/engine";
import {
  applyMove,
  chessResult,
  createInitialState,
  getLegalMoves,
  kingInCheck,
  positionKey,
  sameChessMove,
} from "../../src/games/chess/rules";
import { deserializeChessState, serializeChessState } from "../../src/games/chess/serialization";
import type { ChessBoard, ChessMove, ChessPiece, ChessState } from "../../src/games/chess/types";

function play(state: ChessState, moves: readonly ChessMove[]): ChessState {
  return moves.reduce((current, move) => applyMove(current, move), state);
}

function piece(color: ChessPiece["color"], kind: ChessPiece["kind"]): ChessPiece {
  return { color, kind };
}

function boardOf(cells: Record<string, ChessPiece>): ChessBoard {
  const board = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null as ChessPiece | null));
  for (const [square, value] of Object.entries(cells)) {
    const col = square.charCodeAt(0) - 97;
    const row = 8 - Number(square[1]);
    board[row][col] = value;
  }
  return board;
}

function stateFrom(board: ChessBoard, current: ChessState["currentPlayer"], extras?: Partial<ChessState>): ChessState {
  const draft: ChessState = {
    board,
    currentPlayer: current,
    castling: "-",
    ep: null,
    halfmove: 0,
    fullmove: 1,
    history: [],
    ...extras,
  };
  return { ...draft, history: extras?.history ?? [positionKey(draft)] };
}

describe("chess rules", () => {
  it("starts with 18 white moves and both kings safe", () => {
    const state = createInitialState();
    expect(getLegalMoves(state)).toHaveLength(20);
    expect(chessResult(state).over).toBe(false);
    expect(serializeChessState(deserializeChessState(serializeChessState(state)))).toBe(serializeChessState(state));
  });

  it("castles both sides, and refuses to castle through check", () => {
    const state = stateFrom(
      boardOf({
        e1: piece("white", "k"),
        h1: piece("white", "r"),
        a1: piece("white", "r"),
        e8: piece("black", "k"),
      }),
      "white",
      { castling: "KQ" },
    );
    const kingSide = getLegalMoves(state).find((move) => move.to.col === 6 && move.from.col === 4);
    const queenSide = getLegalMoves(state).find((move) => move.to.col === 2 && move.from.col === 4);
    expect(kingSide).toBeTruthy();
    expect(queenSide).toBeTruthy();
    const castled = applyMove(state, kingSide as ChessMove);
    expect(castled.board[7][6]?.kind).toBe("k");
    expect(castled.board[7][5]?.kind).toBe("r");
    expect(castled.castling).toBe("-");

    const attacked = stateFrom(
      boardOf({
        e1: piece("white", "k"),
        h1: piece("white", "r"),
        e8: piece("black", "k"),
        f4: piece("black", "r"),
      }),
      "white",
      { castling: "K" },
    );
    expect(getLegalMoves(attacked).some((move) => move.from.row === 7 && move.from.col === 4 && move.to.col === 6)).toBe(false);
  });

  it("plays en passant and promotion", () => {
    let state = createInitialState();
    state = play(state, [
      { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } },
      { from: { row: 1, col: 0 }, to: { row: 2, col: 0 } },
      { from: { row: 4, col: 4 }, to: { row: 3, col: 4 } },
      { from: { row: 1, col: 3 }, to: { row: 3, col: 3 } },
    ]);
    const ep = getLegalMoves(state).find((move) => move.to.row === 2 && move.to.col === 3 && move.from.col === 4);
    expect(ep).toBeTruthy();
    state = applyMove(state, ep as ChessMove);
    expect(state.board[2][3]?.color).toBe("white");
    expect(state.board[3][3]).toBeNull();
    expect(state.board[3][4]).toBeNull();

    const promo = stateFrom(
      boardOf({
        e1: piece("white", "k"),
        a8: piece("black", "k"),
        e7: piece("white", "p"),
      }),
      "white",
    );
    const promotions = getLegalMoves(promo).filter((move) => move.from.row === 1 && move.from.col === 4);
    expect(promotions.map((move) => move.promotion).sort()).toEqual(["b", "n", "q", "r"]);
    const knight = applyMove(promo, promotions.find((move) => move.promotion === "n") as ChessMove);
    expect(knight.board[0][4]).toEqual({ color: "white", kind: "n" });
  });

  it("detects checkmate, stalemate, repetition, fifty-move, and insufficient material", () => {
    const mate = stateFrom(
      boardOf({
        e8: piece("black", "k"),
        d7: piece("black", "p"),
        e7: piece("black", "p"),
        f7: piece("black", "p"),
        a8: piece("white", "r"),
        e1: piece("white", "k"),
      }),
      "black",
    );
    expect(kingInCheck(mate.board, "black")).toBe(true);
    expect(chessResult(mate)).toEqual({ over: true, winner: "white", reason: "checkmate" });

    const stale = stateFrom(
      boardOf({
        a8: piece("black", "k"),
        b6: piece("white", "q"),
        c7: piece("white", "k"),
      }),
      "black",
    );
    expect(chessResult(stale)).toEqual({ over: true, winner: null, reason: "stalemate" });

    let repeated = createInitialState();
    const outAndBack: ChessMove[] = [
      { from: { row: 7, col: 6 }, to: { row: 5, col: 5 } },
      { from: { row: 0, col: 6 }, to: { row: 2, col: 5 } },
      { from: { row: 5, col: 5 }, to: { row: 7, col: 6 } },
      { from: { row: 2, col: 5 }, to: { row: 0, col: 6 } },
    ];
    repeated = play(repeated, outAndBack);
    expect(chessResult(repeated).over).toBe(false);
    repeated = play(repeated, outAndBack);
    const repeatedResult = chessResult(repeated);
    expect(repeatedResult.over ? repeatedResult.reason : "").toBe("repetition");

    const fifty = stateFrom(
      boardOf({
        e1: piece("white", "k"),
        e8: piece("black", "k"),
        a2: piece("white", "r"),
      }),
      "white",
      { halfmove: 100 },
    );
    expect(getLegalMoves(fifty)).toHaveLength(0);
    expect(chessResult(fifty)).toMatchObject({ over: true, winner: null, reason: "fifty-move" });

    const lone = stateFrom(boardOf({ e1: piece("white", "k"), e8: piece("black", "k") }), "white");
    const loneResult = chessResult(lone);
    expect(loneResult.over ? loneResult.reason : "").toBe("insufficient");
    const bishop = stateFrom(
      boardOf({ e1: piece("white", "k"), e8: piece("black", "k"), a1: piece("white", "b") }),
      "white",
    );
    const bishopResult = chessResult(bishop);
    expect(bishopResult.over ? bishopResult.reason : "").toBe("insufficient");
    const knights = stateFrom(
      boardOf({
        e1: piece("white", "k"),
        e8: piece("black", "k"),
        b1: piece("white", "n"),
        c1: piece("white", "n"),
      }),
      "white",
    );
    expect(chessResult(knights).over).toBe(false);
  });

  it("rejects an illegal move and round-trips a session save", () => {
    const engine = createChessEngine();
    const session = new GameSession(engine);
    expect(() => session.move({ from: { row: 6, col: 4 }, to: { row: 3, col: 4 } })).toThrow("Illegal move");
    session.move({ from: { row: 6, col: 4 }, to: { row: 4, col: 4 } }, "e2e4");
    const saved = new SaveManager().save(session, engine);
    const restored = new GameSession(engine);
    new SaveManager().load(saved, restored, engine);
    expect(restored.getHistory()).toHaveLength(1);
    expect(sameChessMove(restored.getHistory()[0].move, { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } })).toBe(true);
    expect(() => deserializeChessState("nope")).toThrow();
  });

  it("AI plays a legal move inside the node cap", async () => {
    const state = createInitialState();
    const legal = getLegalMoves(state);
    const level1 = createChessAiLevel1({ seed: 1 });
    const level2 = createChessAiLevel2({ seed: 2 });
    const first = await level1.selectMove(state, legal);
    const second = await level2.selectMove(state, legal);
    expect(legal.some((move) => sameChessMove(move, first))).toBe(true);
    expect(legal.some((move) => sameChessMove(move, second))).toBe(true);
    expect(level2.nodes).toBeLessThanOrEqual(CHESS_NODE_CAP + legal.length);
    const mate = stateFrom(
      boardOf({
        e8: piece("black", "k"),
        a7: piece("black", "p"),
        b7: piece("black", "p"),
        c7: piece("black", "p"),
        h5: piece("white", "q"),
        e1: piece("white", "k"),
      }),
      "white",
    );
    const mateMoves = getLegalMoves(mate);
    const killer = await createChessAiLevel1({ seed: 3 }).selectMove(mate, mateMoves);
    expect(mateMoves.some((move) => sameChessMove(move, killer))).toBe(true);
    expect(applyMove(mate, killer).currentPlayer).toBe("black");
  });
});
