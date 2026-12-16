import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const connect4Manifest = {
  id: "connect4",
  name: "四子棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "紅先黑後，棋子落入該欄最低的空位；橫、直、斜先連四子者勝，滿盤未連則和。",
  descriptionEn:
    "Red drops first. A piece falls to the lowest empty cell of the column. Four in a row wins; a full board with no four is a draw.",
  boardSize: "7 × 6",
  latinName: "Connect Four",
  accent: "accent",
} as const satisfies PluginManifest;
