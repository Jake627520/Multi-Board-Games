import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const gomokuManifest = {
  id: "gomoku",
  name: "五子棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "黑先白後輪流落子，橫、直、斜任一方向先連成五子者勝。",
  descriptionEn:
    "Players alternate placing black and white stones; the first to align five stones in any direction wins.",
  boardSize: "15 × 15",
  latinName: "Gomoku",
  accent: "ink",
} as const satisfies PluginManifest;
