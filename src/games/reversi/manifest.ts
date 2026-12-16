import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const reversiManifest = {
  id: "reversi",
  name: "黑白棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "黑子先行，落子必須夾住並翻轉對方；無法落子則虛手，子多者勝。",
  descriptionEn:
    "Black moves first. A placement must flank and flip opponent discs; a player who cannot move passes. Most discs wins.",
  boardSize: "8 × 8",
  latinName: "Reversi",
  accent: "gold",
} as const satisfies PluginManifest;
