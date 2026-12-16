import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const jungleManifest = {
  id: "jungle",
  name: "鬥獸棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "七路九行，八獸有序。鼠能克象，獅虎可跳河；走入對方獸穴者勝，無子可走者負。",
  descriptionEn:
    "Seven by nine, eight ranked animals. The rat captures the elephant, and lions and tigers leap the river. Enter the enemy den to win.",
  boardSize: "7 × 9",
  latinName: "Jungle",
  accent: "ink",
} as const satisfies PluginManifest;
