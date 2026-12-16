import type { Position } from "../../core/game/types";

/**
 * 黑方先走，對應通行規則裡的藍方。
 * 平台的玩家色只有紅、黑、白，沒有藍，所以先手畫成黑子。
 */
export type JunglePlayer = "black" | "red";

export type JungleAnimal =
  | "rat"
  | "cat"
  | "dog"
  | "wolf"
  | "leopard"
  | "tiger"
  | "lion"
  | "elephant";

export interface JunglePiece {
  readonly player: JunglePlayer;
  readonly animal: JungleAnimal;
}

export interface JungleMove {
  readonly from: Position;
  readonly to: Position;
}

export interface JungleState {
  readonly board: (JunglePiece | null)[][];
  readonly currentPlayer: JunglePlayer;
  readonly winner: JunglePlayer | null;
  readonly moveNumber: number;
}

export type { Position };
