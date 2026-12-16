import type { Position } from "../../core/game/types";

/** 紅在下角先走，黑在上角。 */
export type CheckersPlayer = "red" | "black";

/**
 * from / to / path 都是洞編號。
 * path 是落點（不含起點）。一步的 path 長度是 1；連跳更長。
 * 同一個終點只保留一條最短路徑。
 */
export interface CheckersMove {
  readonly from: number;
  readonly to: number;
  readonly path: readonly number[];
}

export interface CheckersState {
  readonly holes: readonly (CheckersPlayer | null)[];
  readonly currentPlayer: CheckersPlayer;
  readonly winner: CheckersPlayer | null;
  readonly moveNumber: number;
}

export type { Position };
