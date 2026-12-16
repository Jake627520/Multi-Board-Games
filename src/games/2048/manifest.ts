import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const game2048Manifest = {
  id: "2048",
  name: "2048",
  version: CURRENT_PLUGIN_VERSION,
  category: "puzzle",
  runtime: "puzzle",
  capabilities: ["singlePlayer", "ai", "save", "undo", "offline"],
  description: "單人。滑動合併相同數字，目標是做出 2048。可悔棋，也可請助手建議下一步。",
  descriptionEn: "Single player. Slide matching tiles together until you reach 2048. Undo and a suggested move are available.",
  boardSize: "4 × 4",
  latinName: "2048",
  accent: "gold",
} as const satisfies PluginManifest;
