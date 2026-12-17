import { describe, expect, it } from "vitest";
import { createJunqiAiLevel1 } from "../../src/games/junqi/ai";
import { deploymentSquares } from "../../src/games/junqi/board";
import { createJunqiEngine } from "../../src/games/junqi/engine";
import {
  applyMove,
  createInitialState,
  getLegalMoves,
  projectJunqiView,
  sameJunqiMove,
} from "../../src/games/junqi/rules";
import { deserializeJunqiState, serializeJunqiState } from "../../src/games/junqi/serialization";
import type { JunqiPiece, JunqiRank, JunqiState } from "../../src/games/junqi/types";
import { JUNQI_COLS, JUNQI_ROWS } from "../../src/games/junqi/types";

function piece(id: string, owner: JunqiPiece["owner"], rank: JunqiRank, revealed = false): JunqiPiece {
  return { id, owner, rank, revealed };
}

function blank(): (JunqiPiece | null)[][] {
  return Array.from({ length: JUNQI_ROWS }, () => Array.from({ length: JUNQI_COLS }, () => null));
}

function playing(board: (JunqiPiece | null)[][], current: JunqiState["currentPlayer"]): JunqiState {
  return {
    phase: "play",
    board,
    pool: { red: [], black: [] },
    currentPlayer: current,
    winner: null,
    reason: null,
    moveNumber: 10,
    history: ["start"],
  };
}

describe("junqi luzhanqi", () => {
  it("deploys under the placement constraints and can capture the flag", () => {
    expect(deploymentSquares("red")).toHaveLength(25);
    expect(deploymentSquares("black")).toHaveLength(25);
    let state = createInitialState();
    const hq = getLegalMoves(state).find(
      (move) => move.type === "place" && move.pieceId === "r7" && move.row === 0 && (move.col === 1 || move.col === 3),
    );
    expect(hq).toBeUndefined();
    state = applyMove(state, { type: "auto-place", seed: 1 });
    expect(state.pool.red).toHaveLength(0);
    const flag = state.board.flat().find((item) => item?.owner === "red" && item.rank === "flag");
    expect(flag).toBeTruthy();
    const mines = state.board.flat().filter((item) => item?.owner === "red" && item.rank === "mine");
    expect(mines).toHaveLength(3);
    state = applyMove(state, { type: "ready" });
    state = applyMove(state, { type: "auto-place", seed: 2 });
    state = applyMove(state, { type: "ready" });
    expect(state.phase).toBe("play");
    expect(state.currentPlayer).toBe("red");
    expect(serializeJunqiState(deserializeJunqiState(serializeJunqiState(state))).startsWith("JQ41")).toBe(true);
    expect(() => deserializeJunqiState("JQ41|nope")).toThrow();
  });

  it("resolves rank, mine, bomb, camp, railway, and flag", () => {
    const board = blank();
    board[5][0] = piece("r8", "red", "engineer");
    board[5][1] = piece("b10", "black", "mine");
    board[1][0] = piece("r0", "red", "colonel");
    board[1][4] = piece("b1", "black", "lieutenant");
    board[6][0] = piece("b8", "black", "engineer");
    board[4][1] = piece("b2", "black", "captain");
    board[0][1] = piece("b11", "black", "flag");
    board[2][0] = piece("r9", "red", "commander");
    let state = playing(board, "red");
    const dig = applyMove(state, { type: "move", from: { row: 5, col: 0 }, to: { row: 5, col: 1 } });
    expect(dig.board[5][1]?.rank).toBe("engineer");
    expect(dig.board[5][1]?.revealed).toBe(true);

    state = playing(board, "red");
    const straight = getLegalMoves(state).some(
      (move) => move.type === "move" && move.from.row === 1 && move.from.col === 0 && move.to.row === 1 && move.to.col === 4,
    );
    expect(straight).toBe(true);
    expect(
      getLegalMoves(state).some(
        (move) => move.type === "move" && move.from.row === 1 && move.from.col === 0 && move.to.row === 6 && move.to.col === 4,
      ),
    ).toBe(false);
    const engineerRail = playing(
      (() => {
        const next = blank();
        next[1][0] = piece("r8", "red", "engineer");
        next[6][4] = piece("b1", "black", "lieutenant");
        return next;
      })(),
      "red",
    );
    expect(
      getLegalMoves(engineerRail).some(
        (move) => move.type === "move" && move.to.row === 6 && move.to.col === 4,
      ),
    ).toBe(true);

    state = playing(board, "red");
    expect(
      getLegalMoves(state).some((move) => move.type === "move" && move.to.row === 4 && move.to.col === 1),
    ).toBe(false);

    const bombBoard = blank();
    bombBoard[5][2] = piece("r20", "red", "bomb");
    bombBoard[5][3] = piece("b0", "black", "commander");
    const bombed = applyMove(playing(bombBoard, "red"), { type: "move", from: { row: 5, col: 2 }, to: { row: 5, col: 3 } });
    expect(bombed.board[5][3]).toBeNull();

    const flagBoard = blank();
    flagBoard[1][1] = piece("r0", "red", "captain");
    flagBoard[0][1] = piece("b11", "black", "flag");
    const won = applyMove(playing(flagBoard, "red"), { type: "move", from: { row: 1, col: 1 }, to: { row: 0, col: 1 } });
    expect(won.phase).toBe("over");
    expect(won.winner).toBe("red");
    expect(won.reason).toBe("flag");
  });

  it("hides unrevealed enemy ranks from the view, the legal moves, and the AI", async () => {
    const board = blank();
    board[0][1] = piece("b11", "black", "flag");
    board[0][3] = piece("b10", "black", "mine");
    board[10][1] = piece("r11", "red", "flag");
    board[10][0] = piece("r8", "red", "engineer");
    board[6][0] = piece("r0", "red", "colonel");
    const hidden = playing(board, "red");
    const swappedBoard = blank();
    swappedBoard[0][1] = piece("b10", "black", "mine");
    swappedBoard[0][3] = piece("b11", "black", "flag");
    swappedBoard[10][1] = piece("r11", "red", "flag");
    swappedBoard[10][0] = piece("r8", "red", "engineer");
    swappedBoard[6][0] = piece("r0", "red", "colonel");
    const swapped = playing(swappedBoard, "red");

    const view = projectJunqiView(hidden, { role: "player", player: "red" });
    const other = projectJunqiView(swapped, { role: "player", player: "red" });
    expect(view).toEqual(other);
    expect(getLegalMoves(hidden).map((move) => JSON.stringify(move))).toEqual(
      getLegalMoves(swapped).map((move) => JSON.stringify(move)),
    );
    const json = createJunqiEngine().serializeView(view);
    expect(json.match(/flag/g)?.length ?? 0).toBe(1);
    expect(json.match(/mine/g)?.length ?? 0).toBe(0);
    const ai = createJunqiAiLevel1({ seed: 9 });
    const moves = getLegalMoves(hidden);
    const first = await ai.selectMove(view, moves);
    const second = await ai.selectMove(other, moves);
    expect(sameJunqiMove(first, second)).toBe(true);
    expect(moves.some((move) => sameJunqiMove(move, first))).toBe(true);
    expect(ai.nodes).toBeLessThanOrEqual(2000);
  });
});
