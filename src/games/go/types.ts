import type { Position } from "../../core/game/types";

/** 黑先。中國規則的面積計分；貼目 7.5 給白。 */
export type GoColor = "black" | "white";

export type GoBoard = readonly (readonly (GoColor | null)[])[];

export type GoMove = { readonly type: "play"; readonly row: number; readonly col: number } | { readonly type: "pass" };

export interface GoScore {
  readonly black: number;
  readonly white: number;
  readonly komi: number;
  readonly winner: GoColor;
}

export interface GoState {
  readonly board: GoBoard;
  readonly currentPlayer: GoColor;
  readonly passes: number;
  /** 出現過的棋子配置。位置超劫：不能下出任何曾經出現過的配置。 */
  readonly seen: readonly string[];
  readonly phase: "playing" | "over";
  readonly score: GoScore | null;
  readonly winner: GoColor | null;
  readonly moveNumber: number;
}

export const GO_SIZE = 9;
export const GO_KOMI = 7.5;

export type { Position };
