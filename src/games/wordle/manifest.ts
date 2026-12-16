import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const wordleManifest = {
  id: "wordle",
  name: "猜字",
  version: CURRENT_PLUGIN_VERSION,
  category: "casual",
  runtime: "puzzle",
  capabilities: ["singlePlayer", "save", "offline"],
  description: "單人。每天一個五字母英文單字，六次機會。重複字母會各自計色，不會多算。",
  descriptionEn: "Single player. One five-letter word each day, six guesses. Repeated letters are scored one by one.",
  boardSize: "5 × 6",
  latinName: "Wordle",
  accent: "gold",
} as const satisfies PluginManifest;
