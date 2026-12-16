import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const sudokuManifest = {
  id: "sudoku",
  name: "數獨",
  version: CURRENT_PLUGIN_VERSION,
  category: "puzzle",
  runtime: "puzzle",
  capabilities: ["singlePlayer", "save", "undo", "hints", "offline"],
  description: "單人。每盤都只有一組解。可記候選數字、悔棋、逐步提示，並檢查是否為正解。",
  descriptionEn: "Single player. Every generated puzzle has one solution. Notes, undo, stepwise hints, and solution checking.",
  boardSize: "9 × 9",
  latinName: "Sudoku",
  accent: "jade",
} as const satisfies PluginManifest;
