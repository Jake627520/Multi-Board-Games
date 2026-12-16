import type { GameId } from "../game/types";
import { getStorage } from "../persistence/local-storage";

/**
 * Arcade progress and statistics.
 *
 * Keys are `mbg-arcade:` and `mbg-arcade-stats:`.
 * Board saves, autosave, replay, and puzzle saves never read these keys.
 * The payload is plaintext, same as every other local save in this app.
 */
export const ARCADE_SAVE_PREFIX = "mbg-arcade:";
export const ARCADE_STATS_PREFIX = "mbg-arcade-stats:";

export interface ArcadeSave {
  readonly format: "arcade-v1";
  readonly gameId: GameId;
  readonly state: string;
  readonly started: boolean;
  readonly completed: boolean;
  readonly savedAt: string;
}

export interface ArcadeStats {
  readonly format: "arcade-stats-v1";
  readonly gameId: GameId;
  readonly plays: number;
  readonly wins: number;
  readonly bestScore?: number;
}

export function arcadeSaveKey(gameId: GameId): string {
  return `${ARCADE_SAVE_PREFIX}${gameId}`;
}

export function arcadeStatsKey(gameId: GameId): string {
  return `${ARCADE_STATS_PREFIX}${gameId}`;
}

export function emptyArcadeStats(gameId: GameId): ArcadeStats {
  return { format: "arcade-stats-v1", gameId, plays: 0, wins: 0 };
}

function readJson(key: string): unknown {
  try {
    const raw = getStorage().getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function readArcadeSave(gameId: GameId): ArcadeSave | null {
  const value = readJson(arcadeSaveKey(gameId));
  if (typeof value !== "object" || value === null) return null;
  const save = value as Partial<ArcadeSave>;
  if (
    save.format !== "arcade-v1" ||
    save.gameId !== gameId ||
    typeof save.state !== "string" ||
    save.state.length === 0 ||
    typeof save.started !== "boolean" ||
    typeof save.completed !== "boolean" ||
    typeof save.savedAt !== "string"
  ) {
    return null;
  }
  return save as ArcadeSave;
}

export function writeArcadeSave(
  gameId: GameId,
  state: string,
  flags: { readonly started: boolean; readonly completed: boolean },
): boolean {
  const payload: ArcadeSave = {
    format: "arcade-v1",
    gameId,
    state,
    started: flags.started,
    completed: flags.completed,
    savedAt: new Date().toISOString(),
  };
  try {
    getStorage().setItem(arcadeSaveKey(gameId), JSON.stringify(payload));
    return true;
  } catch {
    clearArcadeSave(gameId);
    return false;
  }
}

export function clearArcadeSave(gameId: GameId): void {
  try {
    getStorage().removeItem(arcadeSaveKey(gameId));
  } catch {
    /* storage unavailable */
  }
}

/** An unfinished arcade game the home screen can resume. A finished snapshot does not count. */
export function hasArcadeProgress(gameId: GameId): boolean {
  const save = readArcadeSave(gameId);
  return save !== null && save.started && !save.completed;
}

export function readArcadeStats(gameId: GameId): ArcadeStats {
  const value = readJson(arcadeStatsKey(gameId));
  if (typeof value !== "object" || value === null) return emptyArcadeStats(gameId);
  const stats = value as Partial<ArcadeStats>;
  if (stats.format !== "arcade-stats-v1" || stats.gameId !== gameId) return emptyArcadeStats(gameId);
  if (typeof stats.plays !== "number" || typeof stats.wins !== "number") return emptyArcadeStats(gameId);
  return stats as ArcadeStats;
}

export function writeArcadeStats(stats: ArcadeStats): boolean {
  try {
    getStorage().setItem(arcadeStatsKey(stats.gameId), JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}
