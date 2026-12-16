import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const minesweeperManifest = {
  id: "minesweeper",
  name: "踩地雷",
  version: CURRENT_PLUGIN_VERSION,
  category: "puzzle",
  runtime: "puzzle",
  capabilities: ["singlePlayer", "save", "hints", "offline"],
  description: "單人。第一下落在安全區。可選難度、插旗、對數字和弦，提示會先走能確定的推論。",
  descriptionEn:
    "Single player. The first click is safe. Choose a difficulty, flag, chord, and take a hint that prefers a forced move.",
  boardSize: "9 × 9",
  latinName: "Minesweeper",
  accent: "ink",
} as const satisfies PluginManifest;
