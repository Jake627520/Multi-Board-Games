import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const pongManifest = {
  id: "pong",
  name: "乒乓球",
  version: CURRENT_PLUGIN_VERSION,
  category: "arcade",
  runtime: "realtime",
  capabilities: ["localMultiplayer", "ai", "save", "offline"],
  description: "雙人各控一邊，或左邊由你、右邊由電腦。先得 7 分。",
  descriptionEn: "Two local paddles, or play the left paddle against the computer. First to 7.",
  boardSize: "first to 7",
  latinName: "Pong",
  accent: "ink",
} as const satisfies PluginManifest;
