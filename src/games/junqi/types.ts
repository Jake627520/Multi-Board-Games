import type { Position } from "../../core/game/types";

/**
 * 兩人陸戰棋（軍棋）常見棋子。id 是佈陣用的代號，不表示階級；
 * 階級只放在 rank。投影給對手時不帶 id。
 */
export type JunqiPlayer = "red" | "black";

export type JunqiRank =
  | "commander"
  | "general"
  | "major-general"
  | "brigadier"
  | "colonel"
  | "major"
  | "captain"
  | "lieutenant"
  | "engineer"
  | "bomb"
  | "mine"
  | "flag";

export interface JunqiPiece {
  readonly id: string;
  readonly owner: JunqiPlayer;
  readonly rank: JunqiRank;
  readonly revealed: boolean;
}

export type JunqiPhase = "deploy-red" | "deploy-black" | "play" | "over";

export type JunqiEnd = "flag" | "nomove" | "repetition" | null;

export interface JunqiState {
  readonly phase: JunqiPhase;
  readonly board: readonly (readonly (JunqiPiece | null)[])[];
  readonly pool: { readonly red: readonly JunqiPiece[]; readonly black: readonly JunqiPiece[] };
  readonly currentPlayer: JunqiPlayer;
  readonly winner: JunqiPlayer | null;
  readonly reason: JunqiEnd;
  readonly moveNumber: number;
  readonly history: readonly string[];
}

export type JunqiMove =
  | { readonly type: "place"; readonly pieceId: string; readonly row: number; readonly col: number }
  | { readonly type: "unplace"; readonly row: number; readonly col: number }
  | { readonly type: "auto-place"; readonly seed: number }
  | { readonly type: "ready" }
  | { readonly type: "move"; readonly from: Position; readonly to: Position };

/** 給玩家與 AI 的投影。未知階級是 null，不含棋子 id。 */
export interface JunqiViewPiece {
  readonly owner: JunqiPlayer;
  readonly rank: JunqiRank | null;
  readonly revealed: boolean;
}

export interface JunqiViewState {
  readonly phase: JunqiPhase;
  readonly board: readonly (readonly (JunqiViewPiece | null)[])[];
  readonly pool: readonly { readonly id: string; readonly rank: JunqiRank }[];
  readonly currentPlayer: JunqiPlayer;
  readonly winner: JunqiPlayer | null;
  readonly reason: JunqiEnd;
  readonly viewer: JunqiPlayer | null;
}

export const JUNQI_ROWS = 12;
export const JUNQI_COLS = 5;

export const RANK_STRENGTH: Record<JunqiRank, number> = {
  commander: 9,
  general: 8,
  "major-general": 7,
  brigadier: 6,
  colonel: 5,
  major: 4,
  captain: 3,
  lieutenant: 2,
  engineer: 1,
  bomb: 0,
  mine: 0,
  flag: 0,
};

export const RANK_CODE: Record<JunqiRank, string> = {
  commander: "C",
  general: "G",
  "major-general": "S",
  brigadier: "B",
  colonel: "T",
  major: "M",
  captain: "L",
  lieutenant: "P",
  engineer: "E",
  bomb: "Z",
  mine: "D",
  flag: "F",
};

export const CODE_RANK: Record<string, JunqiRank> = Object.fromEntries(
  Object.entries(RANK_CODE).map(([rank, code]) => [code, rank]),
) as Record<string, JunqiRank>;
