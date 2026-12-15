import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const xiangqiManifest = {
  id: "xiangqi",
  name: "中國象棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "河界分兩岸，將帥不出九宮；車馬炮各展其能，擒王者勝。",
  descriptionEn:
    "Divided by the river, generals stay in palace; deploy chariots, horses, and cannons to checkmate the enemy King.",
  boardSize: "9 × 10",
  latinName: "Xiangqi",
  accent: "accent",
} as const satisfies PluginManifest;
