import type { Position } from "../../core/game/types";

/** 白先。平台的 Player 聯集已有 white / black。 */
export type ChessColor = "white" | "black";

export type PieceKind = "k" | "q" | "r" | "b" | "n" | "p";

export interface ChessPiece {
  readonly color: ChessColor;
  readonly kind: PieceKind;
}

export type ChessBoard = readonly (readonly (ChessPiece | null)[])[];

/** 升變只允許后、車、象、馬。 */
export type PromotionKind = "q" | "r" | "b" | "n";

export interface ChessMove {
  readonly from: Position;
  readonly to: Position;
  readonly promotion?: PromotionKind;
}

/**
 * history 含目前局面的位置鍵（棋子、行棋方、王車易位、吃過路兵格）。
 * 三次重複用它計次。半步與回合數不進鍵。
 */
export interface ChessState {
  readonly board: ChessBoard;
  readonly currentPlayer: ChessColor;
  readonly castling: string;
  readonly ep: Position | null;
  readonly halfmove: number;
  readonly fullmove: number;
  readonly history: readonly string[];
}

export type ChessDrawReason = "stalemate" | "repetition" | "fifty-move" | "insufficient";

export type ChessResult =
  | { readonly over: false; readonly inCheck: boolean }
  | { readonly over: true; readonly winner: ChessColor | null; readonly reason: "checkmate" | ChessDrawReason };
