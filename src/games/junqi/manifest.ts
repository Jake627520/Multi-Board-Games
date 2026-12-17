import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const junqiManifest = {
  id: "junqi",
  name: "軍棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "hidden-info",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "兩人陸戰棋。暗子佈陣，階級較高者勝，工兵挖雷，炸彈同盡，奪旗勝。",
  descriptionEn:
    "Two-player Luzhanqi. Hidden deployment. Higher rank wins, engineers defuse mines, bombs destroy both, capturing the flag wins.",
  boardSize: "12 × 5",
  latinName: "Junqi",
  accent: "accent",
} as const satisfies PluginManifest;
