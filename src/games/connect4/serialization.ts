/**
 * 四子棋緊湊序列化格式 "CF41"。
 *
 * CF41|<board>|<currentPlayer>|<winner>|<isDraw>|<moveNumber>
 *
 * 棋盤 6 列 7 欄，空格 run-length，紅 "r"、黑 "b"。
 * 勝負與和局依盤面重算；寫入的結果跟連四不一致就拒絕。
 */
import { decodeBoard, encodeBoard } from "../shared/board-fen";
import { assertPartCount, decodeRequiredInt } from "../shared/compact-fields";
import { COLS, ROWS } from "./board";
import { findWinner, isBoardFull } from "./rules";
import type { Connect4Player, Connect4State } from "./types";

const VERSION_TAG = "CF41";
const FIELD_COUNT = 6;

function playerToCode(player: Connect4Player): string {
  return player === "red" ? "r" : "b";
}

function codeToPlayer(code: string, context: string): Connect4Player {
  if (code === "r") return "red";
  if (code === "b") return "black";
  throw new Error(`${context}: invalid player code "${code}"`);
}

function winnerToCode(winner: Connect4Player | null): string {
  return winner === null ? "-" : playerToCode(winner);
}

function codeToWinner(code: string, context: string): Connect4Player | null {
  if (code === "-") return null;
  return codeToPlayer(code, context);
}

export function serializeConnect4State(state: Connect4State): string {
  const rows = state.board.map((row) => row.map((cell) => (cell === null ? null : playerToCode(cell))));
  return [
    VERSION_TAG,
    encodeBoard(rows),
    playerToCode(state.currentPlayer),
    winnerToCode(state.winner),
    state.isDraw ? "1" : "0",
    String(state.moveNumber),
  ].join("|");
}

export function deserializeConnect4State(serialized: string): Connect4State {
  if (typeof serialized !== "string" || serialized.length === 0) {
    throw new Error("Invalid connect4 serialized payload: expected a non-empty string");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) {
    throw new Error(`Unrecognized connect4 serialized format (expected "${VERSION_TAG}|...")`);
  }
  const parts = serialized.split("|");
  assertPartCount(parts, FIELD_COUNT, "Invalid CF41 payload");
  const [, fen, currentCode, winnerCode, drawCode, moveCode] = parts;
  if (drawCode !== "0" && drawCode !== "1") {
    throw new Error(`Invalid CF41 isDraw: expected "0"/"1", got "${drawCode}"`);
  }

  const board = decodeBoard(fen, ROWS, COLS, (token, r, c) => {
    if (token === "r") return "red" as const;
    if (token === "b") return "black" as const;
    throw new Error(`Invalid CF41 board token "${token}" at (${r},${c})`);
  });

  const currentPlayer = codeToPlayer(currentCode, "Invalid CF41 currentPlayer");
  const claimedWinner = codeToWinner(winnerCode, "Invalid CF41 winner");
  const claimedDraw = drawCode === "1";
  const moveNumber = decodeRequiredInt(moveCode, "Invalid CF41 moveNumber");
  if (moveNumber < 1) throw new Error("Invalid CF41 moveNumber");

  const winner = findWinner(board);
  const draw = winner === null && isBoardFull(board);
  if (claimedWinner !== winner) {
    throw new Error(`Invalid CF41 winner: payload says "${winnerCode}" but the board does not`);
  }
  if (claimedDraw !== draw) {
    throw new Error("Invalid CF41 isDraw: does not match the board");
  }

  return { board, currentPlayer, winner, isDraw: draw, moveNumber };
}
