import type { GameId } from "../game/types";
import { getStorage } from "../persistence/local-storage";

/**
 * Puzzle progress and statistics.
 *
 * Keys are `mbg-puzzle:` and `mbg-puzzle-stats:`, not `mbg-save:` or `mbg-autosave:`.
 * SaveManager, replay, and board autosave never read these keys.
 * The payload is plaintext, same as every other local save in this app.
 */
export const PUZZLE_SAVE_PREFIX = "mbg-puzzle:";
export const PUZZLE_STATS_PREFIX = "mbg-puzzle-stats:";

export interface PuzzleSave {
  readonly format: "puzzle-v1";
  readonly gameId: GameId;
  readonly state: string;
  readonly started: boolean;
  readonly completed: boolean;
  readonly savedAt: string;
}

export interface PuzzleRecord {
  readonly at: string;
  readonly label: string;
  readonly won: boolean;
  readonly score?: number;
  readonly timeMs?: number;
  readonly detail?: string;
}

export interface DifficultyStat {
  readonly plays: number;
  readonly wins: number;
  readonly bestTimeMs?: number;
  readonly bestScore?: number;
}

export interface PuzzleStats {
  readonly format: "puzzle-stats-v1";
  readonly gameId: GameId;
  readonly plays: number;
  readonly wins: number;
  readonly bestScore?: number;
  readonly bestTimeMs?: number;
  readonly currentStreak?: number;
  readonly bestStreak?: number;
  readonly lastPlayedOn?: string;
  readonly guessDistribution?: readonly number[];
  readonly records?: readonly PuzzleRecord[];
  readonly byDifficulty?: Readonly<Record<string, DifficultyStat>>;
}

export function puzzleSaveKey(gameId: GameId): string {
  return `${PUZZLE_SAVE_PREFIX}${gameId}`;
}

export function puzzleStatsKey(gameId: GameId): string {
  return `${PUZZLE_STATS_PREFIX}${gameId}`;
}

export function emptyPuzzleStats(gameId: GameId): PuzzleStats {
  return { format: "puzzle-stats-v1", gameId, plays: 0, wins: 0 };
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

function isRecord(value: unknown): value is PuzzleRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<PuzzleRecord>;
  return typeof record.at === "string" && typeof record.label === "string" && typeof record.won === "boolean";
}

export function readPuzzleSave(gameId: GameId): PuzzleSave | null {
  const value = readJson(puzzleSaveKey(gameId));
  if (typeof value !== "object" || value === null) return null;
  const save = value as Partial<PuzzleSave>;
  if (
    save.format !== "puzzle-v1" ||
    save.gameId !== gameId ||
    typeof save.state !== "string" ||
    save.state.length === 0 ||
    typeof save.started !== "boolean" ||
    typeof save.completed !== "boolean" ||
    typeof save.savedAt !== "string"
  ) {
    return null;
  }
  return save as PuzzleSave;
}

export function writePuzzleSave(
  gameId: GameId,
  state: string,
  flags: { readonly started: boolean; readonly completed: boolean },
): boolean {
  const payload: PuzzleSave = {
    format: "puzzle-v1",
    gameId,
    state,
    started: flags.started,
    completed: flags.completed,
    savedAt: new Date().toISOString(),
  };
  try {
    getStorage().setItem(puzzleSaveKey(gameId), JSON.stringify(payload));
    return true;
  } catch {
    clearPuzzleSave(gameId);
    return false;
  }
}

export function clearPuzzleSave(gameId: GameId): void {
  try {
    getStorage().removeItem(puzzleSaveKey(gameId));
  } catch {
    /* storage unavailable */
  }
}

/** An unfinished puzzle the home screen can resume. A finished snapshot does not count. */
export function hasPuzzleProgress(gameId: GameId): boolean {
  const save = readPuzzleSave(gameId);
  return save !== null && save.started && !save.completed;
}

export function readPuzzleStats(gameId: GameId): PuzzleStats {
  const value = readJson(puzzleStatsKey(gameId));
  if (typeof value !== "object" || value === null) return emptyPuzzleStats(gameId);
  const stats = value as Partial<PuzzleStats>;
  if (stats.format !== "puzzle-stats-v1" || stats.gameId !== gameId) return emptyPuzzleStats(gameId);
  if (typeof stats.plays !== "number" || typeof stats.wins !== "number") return emptyPuzzleStats(gameId);
  if (stats.records !== undefined && !Array.isArray(stats.records)) return emptyPuzzleStats(gameId);
  if (stats.records?.some((record) => !isRecord(record))) return emptyPuzzleStats(gameId);
  return stats as PuzzleStats;
}

export function writePuzzleStats(stats: PuzzleStats): boolean {
  try {
    getStorage().setItem(puzzleStatsKey(stats.gameId), JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}
