import type { PluginCapability } from "../core/plugin/manifest";

/**
 * 三款現有棋種實際做得到的能力。
 * `hints` 是合法名稱，但平台沒有提示，所以不放進來。
 * `offline` 表示對局不需要遊戲伺服器，不是 PWA。
 */
export const CURRENT_BOARD_CAPABILITIES = [
  "singlePlayer",
  "localMultiplayer",
  "ai",
  "save",
  "replay",
  "undo",
  "offline",
] as const satisfies readonly PluginCapability[];

/** 與目前平台版本對齊的插件版本。 */
export const CURRENT_PLUGIN_VERSION = "0.6.0";

export const BOARD_CATEGORY = "board";
