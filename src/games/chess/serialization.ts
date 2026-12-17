/**
 * CH41|<placement>|<side>|<castling>|<ep>|<halfmove>|<fullmove>|<history>
 * history 以逗號分隔的位置鍵，空格寫成 ~。過長的 payload 直接拒絕。
 */
import { decodeRequiredInt } from "../shared/compact-fields";
import { pieceFromLetter, positionKey } from "./rules";
import type { ChessBoard, ChessColor, ChessPiece, ChessState } from "./types";

const VERSION_TAG = "CH41";
const MAX_LENGTH = 200_000;

function sideCode(color: ChessColor): string {
  return color === "white" ? "w" : "b";
}

function parsePlacement(fen: string): ChessBoard {
  const ranks = fen.split("/");
  if (ranks.length !== 8) throw new Error("Invalid CH41 placement");
  const board: (ChessPiece | null)[][] = [];
  for (const rank of ranks) {
    const row: (ChessPiece | null)[] = [];
    for (const char of rank) {
      if (char >= "1" && char <= "8") {
        for (let i = 0; i < Number(char); i += 1) row.push(null);
        continue;
      }
      const piece = pieceFromLetter(char);
      if (!piece) throw new Error(`Invalid CH41 piece "${char}"`);
      row.push(piece);
    }
    if (row.length !== 8) throw new Error("Invalid CH41 rank width");
    board.push(row);
  }
  return board;
}

function encodeKey(key: string): string {
  return key.replaceAll(" ", "~");
}

function decodeKey(key: string): string {
  return key.replaceAll("~", " ");
}

function parseSquare(token: string): { row: number; col: number } | null {
  if (token === "-") return null;
  if (!/^[a-h][1-8]$/.test(token)) throw new Error(`Invalid CH41 en passant "${token}"`);
  return { row: 8 - Number(token[1]), col: token.charCodeAt(0) - 97 };
}

export function serializeChessState(state: ChessState): string {
  const key = positionKey(state);
  const history = state.history.length > 0 ? state.history : [key];
  return [
    VERSION_TAG,
    key.split(" ")[0],
    sideCode(state.currentPlayer),
    state.castling,
    state.ep ? key.split(" ")[3] : "-",
    String(state.halfmove),
    String(state.fullmove),
    history.map(encodeKey).join(","),
  ].join("|");
}

export function deserializeChessState(serialized: string): ChessState {
  if (typeof serialized !== "string" || serialized.length === 0 || serialized.length > MAX_LENGTH) {
    throw new Error("Invalid CH41 payload");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) throw new Error("Unrecognized chess serialized format");
  const parts = serialized.split("|");
  if (parts.length !== 8) throw new Error("Invalid CH41 payload");
  const [, placement, side, castling, epCode, halfCode, fullCode, historyCode] = parts;
  if (side !== "w" && side !== "b") throw new Error("Invalid CH41 side");
  if (!/^(KQ?k?q?|K?Qk?q?|K?Q?kq?|K?Q?k?q|-)$/.test(castling ?? "")) {
    if (castling !== "-" && !/^[KQkq]{1,4}$/.test(castling ?? "")) throw new Error("Invalid CH41 castling");
    if (new Set(castling).size !== (castling ?? "").length) throw new Error("Invalid CH41 castling");
  }
  const board = parsePlacement(placement ?? "");
  const kings = { white: 0, black: 0 };
  for (const row of board) {
    for (const piece of row) {
      if (piece?.kind === "k") kings[piece.color] += 1;
    }
  }
  if (kings.white !== 1 || kings.black !== 1) throw new Error("Invalid CH41 kings");
  const halfmove = decodeRequiredInt(halfCode ?? "", "Invalid CH41 halfmove");
  const fullmove = decodeRequiredInt(fullCode ?? "", "Invalid CH41 fullmove");
  if (halfmove < 0 || halfmove > 150 || fullmove < 1 || fullmove > 1000) throw new Error("Invalid CH41 clocks");
  const history = (historyCode ?? "").split(",").filter((item) => item !== "").map(decodeKey);
  if (history.length === 0 || history.length > 2000) throw new Error("Invalid CH41 history");
  const state: ChessState = {
    board,
    currentPlayer: side === "w" ? "white" : "black",
    castling: castling === "" ? "-" : (castling ?? "-"),
    ep: parseSquare(epCode ?? "-"),
    halfmove,
    fullmove,
    history,
  };
  if (history[history.length - 1] !== positionKey(state)) throw new Error("Invalid CH41 history");
  return state;
}
