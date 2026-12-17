import { squareName } from "./rules";
import type { ChessMove, ChessState } from "./types";

/** 座標記譜（e2e4、e7e8=Q）。王車易位寫 O-O / O-O-O。 */
export function toChessNotation(state: ChessState, move: ChessMove): string {
  const piece = state.board[move.from.row]?.[move.from.col];
  if (piece?.kind === "k" && Math.abs(move.to.col - move.from.col) === 2) {
    return move.to.col > move.from.col ? "O-O" : "O-O-O";
  }
  const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : "";
  return `${squareName(move.from)}${squareName(move.to)}${promo}`;
}
