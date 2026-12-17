import type { GameAccent, GameId, GamePresentation } from "../game/types";
import { PluginManifestError } from "./errors";

/**
 * 計畫裡的四種 runtime。
 * 四種 runtime 都有載入迴圈。arcade 走 realtime，不走棋局或謎題契約。
 */
export const RUNTIME_KINDS = ["turn-based", "hidden-info", "puzzle", "realtime"] as const;
export type RuntimeKind = (typeof RUNTIME_KINDS)[number];

export const IMPLEMENTED_RUNTIME_KINDS = ["turn-based", "hidden-info", "puzzle", "realtime"] as const;
export type ImplementedRuntimeKind = (typeof IMPLEMENTED_RUNTIME_KINDS)[number];

export const PLUGIN_CAPABILITIES = [
  "singlePlayer",
  "localMultiplayer",
  "ai",
  "save",
  "replay",
  "undo",
  "hints",
  "offline",
] as const;
export type PluginCapability = (typeof PLUGIN_CAPABILITIES)[number];

const ACCENTS = ["accent", "ink", "jade", "gold"] as const satisfies readonly GameAccent[];

/** 首頁卡片與切換器需要的欄位。引擎與 manifest 都帶得動，不必先載入規則。 */
export interface GameListing extends GamePresentation {
  readonly id: GameId;
  readonly name: string;
}

export interface PluginManifest extends GameListing {
  readonly version: string;
  readonly category: string;
  readonly runtime: RuntimeKind;
  readonly capabilities: readonly PluginCapability[];
}

const RUNTIME_SET: ReadonlySet<string> = new Set(RUNTIME_KINDS);
const CAPABILITY_SET: ReadonlySet<string> = new Set(PLUGIN_CAPABILITIES);
const ACCENT_SET: ReadonlySet<string> = new Set(ACCENTS);
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

export function isImplementedRuntime(kind: RuntimeKind): kind is ImplementedRuntimeKind {
  return kind === "turn-based" || kind === "hidden-info" || kind === "puzzle" || kind === "realtime";
}

function readObject(input: unknown): Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new PluginManifestError("Manifest must be an object");
  }
  return input as Record<string, unknown>;
}

function requiredToken(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "" || value !== value.trim() || /\s/.test(value)) {
    throw new PluginManifestError(`Invalid ${field}`);
  }
  return value;
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "" || value !== value.trim()) {
    throw new PluginManifestError(`Invalid ${field}`);
  }
  return value;
}

function optionalText(value: unknown, field: string): void {
  if (value === undefined) return;
  requiredText(value, field);
}

/**
 * 註冊前的結構檢查。四種 runtime 名稱都可以過；
 * 載入時要對上對應的引擎，那是 registry 的事。
 */
export function validateManifest(input: unknown): asserts input is PluginManifest {
  const manifest = readObject(input);
  requiredToken(manifest.id, "id");
  requiredText(manifest.name, "name");
  if (typeof manifest.version !== "string" || !VERSION_PATTERN.test(manifest.version)) {
    throw new PluginManifestError(`Invalid version: ${String(manifest.version)}`);
  }
  requiredText(manifest.category, "category");
  if (typeof manifest.runtime !== "string" || !RUNTIME_SET.has(manifest.runtime)) {
    throw new PluginManifestError(`Unknown runtime: ${String(manifest.runtime)}`);
  }
  if (!Array.isArray(manifest.capabilities)) {
    throw new PluginManifestError("Invalid capabilities");
  }
  const seen = new Set<string>();
  for (const capability of manifest.capabilities) {
    if (typeof capability !== "string" || !CAPABILITY_SET.has(capability)) {
      throw new PluginManifestError(`Unknown capability: ${String(capability)}`);
    }
    if (seen.has(capability)) {
      throw new PluginManifestError(`Duplicate capability: ${capability}`);
    }
    seen.add(capability);
  }
  optionalText(manifest.description, "description");
  optionalText(manifest.descriptionEn, "descriptionEn");
  optionalText(manifest.boardSize, "boardSize");
  optionalText(manifest.latinName, "latinName");
  if (manifest.accent !== undefined && (typeof manifest.accent !== "string" || !ACCENT_SET.has(manifest.accent))) {
    throw new PluginManifestError(`Invalid accent: ${String(manifest.accent)}`);
  }
}
