import type { PluginManifest } from "../../core/plugin/manifest";
import { CURRENT_PLUGIN_VERSION } from "../plugin-meta";

export const tetrisManifest = {
  id: "tetris",
  name: "俄羅斯方塊",
  version: CURRENT_PLUGIN_VERSION,
  category: "arcade",
  runtime: "realtime",
  capabilities: ["singlePlayer", "localMultiplayer", "save", "offline"],
  description: "左右移動、旋轉、消行。單人一直玩到頂；雙人消兩行以上會把垃圾行丟給對方。",
  descriptionEn: "Move, rotate, and clear lines. Solo play ends at the top. In two-player, a double or better sends garbage.",
  boardSize: "10 × 20",
  latinName: "Tetris",
  accent: "gold",
} as const satisfies PluginManifest;
