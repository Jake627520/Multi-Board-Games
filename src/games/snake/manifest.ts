import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const snakeManifest = {
  id: "snake",
  name: "貪食蛇",
  version: CURRENT_PLUGIN_VERSION,
  category: "arcade",
  runtime: "realtime",
  capabilities: ["singlePlayer", "localMultiplayer", "save", "offline"],
  description: "吃到食物會變長也會變快。撞牆、撞到自己或另一條蛇就結束。",
  descriptionEn: "Food makes the snake longer and faster. Hitting a wall, yourself, or the other snake ends the run.",
  boardSize: "20 × 16",
  latinName: "Snake",
  accent: "jade",
} as const satisfies PluginManifest;
