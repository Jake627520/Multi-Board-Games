import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const breakoutManifest = {
  id: "breakout",
  name: "打磚塊",
  version: CURRENT_PLUGIN_VERSION,
  category: "arcade",
  runtime: "realtime",
  capabilities: ["singlePlayer", "save", "offline"],
  description: "單人。擋板把球彈回去，磚會碎、會加分。三關，三條命。",
  descriptionEn: "Single player. Bounce the ball, break bricks, and clear three levels. You have three lives.",
  boardSize: "3 levels",
  latinName: "Breakout",
  accent: "accent",
} as const satisfies PluginManifest;
