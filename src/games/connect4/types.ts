import type { Position } from "../../core/game/types";

/** 紅先。平台沒有黃色，後手用黑子。 */
export type Connect4Player = "red" | "black";

/** row 是重力落下後的那一列（0 在上、5 在底）。只給欄、或列號不對，都是非法。 */
export interface Connect4Move {
  readonly row: number;
  readonly col: number;
}

export interface Connect4State {
  readonly board: (Connect4Player | null)[][];
  readonly currentPlayer: Connect4Player;
  readonly winner: Connect4Player | null;
  readonly isDraw: boolean;
  readonly moveNumber: number;
}

export type { Position };
