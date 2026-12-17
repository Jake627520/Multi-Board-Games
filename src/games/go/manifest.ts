import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const goManifest = {
  id: "go",
  name: "圍棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "9 路。黑先。禁自殺、位置超劫；連棄兩手後以中國規則面積計分，白貼 7.5 目。",
  descriptionEn:
    "9×9. Black first. No suicide, positional superko. After two passes, Chinese area scoring with 7.5 komi for white.",
  boardSize: "9 × 9",
  latinName: "Go",
  accent: "ink",
} as const satisfies PluginManifest;
