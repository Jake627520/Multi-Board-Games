import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const memoryManifest = {
  id: "memory",
  name: "翻牌配對",
  version: CURRENT_PLUGIN_VERSION,
  category: "casual",
  runtime: "puzzle",
  capabilities: ["singlePlayer", "localMultiplayer", "save", "offline"],
  description: "單人或同機雙人。翻開兩張相同的牌即配對。單人計時、計步；雙人配對後可再翻一次。",
  descriptionEn:
    "Solo or local two-player. Flip two matching cards to clear them. Solo records time and moves; a match lets the same player go again.",
  boardSize: "4 × 4",
  latinName: "Memory Match",
  accent: "accent",
} as const satisfies PluginManifest;
