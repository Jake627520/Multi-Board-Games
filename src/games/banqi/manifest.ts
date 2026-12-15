import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const banqiManifest = {
  id: "banqi",
  name: "暗棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "hidden-info",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "棋子全部倒扣，翻開才知敵我；階級相剋，吃光對方即勝。",
  descriptionEn:
    "Pieces start face-down. Flip to reveal allegiance and use rank hierarchy to eliminate the opponent.",
  boardSize: "8 × 4",
  latinName: "Banqi",
  accent: "jade",
} as const satisfies PluginManifest;
