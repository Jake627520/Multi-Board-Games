import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const chineseCheckersManifest = {
  id: "chinese-checkers",
  name: "跳棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "標準星盤兩人對坐。一步走鄰洞，或連跳過相鄰棋子；先把十子走滿對面角者勝。",
  descriptionEn:
    "Two players on the standard star. Step to an adjacent hole or chain jumps. Fill the opposite corner to win.",
  boardSize: "121 洞",
  latinName: "Chinese Checkers",
  accent: "jade",
} as const satisfies PluginManifest;
