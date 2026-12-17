import type { PluginManifest } from "../../core/plugin/manifest";
import { BOARD_CATEGORY, CURRENT_BOARD_CAPABILITIES, CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const chessManifest = {
  id: "chess",
  name: "國際象棋",
  version: CURRENT_PLUGIN_VERSION,
  category: BOARD_CATEGORY,
  runtime: "turn-based",
  capabilities: CURRENT_BOARD_CAPABILITIES,
  description: "白先。含王車易位、吃過路兵、升變、將軍、將死、逼和，以及三次重複、五十步、子力不足的和局。",
  descriptionEn:
    "White moves first. Castling, en passant, promotion, check, checkmate, stalemate, and draws by repetition, the fifty-move rule, and insufficient material.",
  boardSize: "8 × 8",
  latinName: "Chess",
  accent: "gold",
} as const satisfies PluginManifest;
