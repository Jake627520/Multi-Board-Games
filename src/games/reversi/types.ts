import type { Position } from "../../core/game/types";

export type ReversiPlayer = "black" | "white";

export type ReversiMove =
  | { readonly type: "place"; readonly row: number; readonly col: number }
  | { readonly type: "pass" };

export interface ReversiState {
  readonly board: (ReversiPlayer | null)[][];
  readonly currentPlayer: ReversiPlayer;
  readonly winner: ReversiPlayer | null;
  readonly isDraw: boolean;
  readonly moveNumber: number;
}

export type { Position };
