/**
 * 黑白棋緊湊序列化格式 "RVS1"。
 *
 * RVS1|<board>|<currentPlayer>|<winner>|<isDraw>|<moveNumber>
 *
 * 棋盤與五子棋相同：空格 run-length，黑 "b"、白 "w"。
 * 終局的勝負以盤面子數重算；寫入的 winner 與結果不符就拒絕，避免存檔改寫勝方。
 */
import type { ReversiPlayer, ReversiState } from "./types";
import { decodeBoard, encodeBoard } from "../shared/board-fen";
import { assertPartCount, decodeRequiredInt } from "../shared/compact-fields";
import { countDiscs, getWinner, isGameOver } from "./rules";

const VERSION_TAG = "RVS1";
const ROWS = 8;
const COLS = 8;
const FIELD_COUNT = 6;

function playerToCode(player: ReversiPlayer): string {
  return player === "black" ? "b" : "w";
}

function codeToPlayer(code: string, context: string): ReversiPlayer {
  if (code === "b") return "black";
  if (code === "w") return "white";
  throw new Error(`${context}: invalid player code "${code}"`);
}

function winnerToCode(winner: ReversiPlayer | null): string {
  return winner === null ? "-" : playerToCode(winner);
}

function codeToWinner(code: string, context: string): ReversiPlayer | null {
  if (code === "-") return null;
  return codeToPlayer(code, context);
}

export function serializeReversiState(state: ReversiState): string {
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

export function deserializeReversiState(serialized: string): ReversiState {
  if (typeof serialized !== "string" || serialized.length === 0) {
    throw new Error("Invalid reversi serialized payload: expected a non-empty string");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) {
    throw new Error(`Unrecognized reversi serialized format (expected "${VERSION_TAG}|...")`);
  }
  const parts = serialized.split("|");
  assertPartCount(parts, FIELD_COUNT, "Invalid RVS1 payload");
  const [, fen, currentCode, winnerCode, drawCode, moveCode] = parts;
  if (drawCode !== "0" && drawCode !== "1") {
    throw new Error(`Invalid RVS1 isDraw: expected "0"/"1", got "${drawCode}"`);
  }

  const board = decodeBoard(fen, ROWS, COLS, (token, r, c) => {
    if (token === "b") return "black" as const;
    if (token === "w") return "white" as const;
    throw new Error(`Invalid RVS1 board token "${token}" at (${r},${c})`);
  });

  const currentPlayer = codeToPlayer(currentCode, "Invalid RVS1 currentPlayer");
  const claimedWinner = codeToWinner(winnerCode, "Invalid RVS1 winner");
  const claimedDraw = drawCode === "1";
  const moveNumber = decodeRequiredInt(moveCode, "Invalid RVS1 moveNumber");
  if (moveNumber < 1) throw new Error("Invalid RVS1 moveNumber");

  const draft: ReversiState = {
    board,
    currentPlayer,
    winner: null,
    isDraw: false,
    moveNumber,
  };
  const over = isGameOver(draft);
  const winner = over ? getWinner(draft) : null;
  const isDraw = over && winner === null;
  if (claimedWinner !== winner) {
    throw new Error(
      `Invalid RVS1 winner: payload says "${winnerCode}" but the disc count is ${countDiscs(board).black}-${countDiscs(board).white}`,
    );
  }
  if (claimedDraw !== isDraw) {
    throw new Error("Invalid RVS1 isDraw: does not match the disc count");
  }

  return { board, currentPlayer, winner, isDraw, moveNumber };
}
