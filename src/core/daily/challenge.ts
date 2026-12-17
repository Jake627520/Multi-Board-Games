import { hashSeed } from "../puzzle/random";
import type { GameId } from "../game/types";

/** 日期種子的每日挑戰。Wordle 原本就有；另外四款謎題用同一天的穩定種子。 */
export const DAILY_CHALLENGE_GAMES = ["2048", "minesweeper", "sudoku", "memory", "wordle"] as const;

export type DailyChallengeGame = (typeof DAILY_CHALLENGE_GAMES)[number];

export function isDailyChallengeGame(id: GameId): id is DailyChallengeGame {
  return (DAILY_CHALLENGE_GAMES as readonly string[]).includes(id);
}

export function calendarDate(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function dailySeed(gameId: string, date = calendarDate()): number {
  return hashSeed(`daily:${gameId}:${date}`) || 1;
}

let pending: { readonly id: GameId; readonly date: string } | null = null;

export function armDaily(id: GameId, date = calendarDate()): void {
  pending = { id, date };
}

export function clearDaily(): void {
  pending = null;
}

/** 讀取而不清掉，避免 React 嚴格模式把初始化跑兩次時丢掉種子。 */
export function peekDailySeed(id: GameId): number | null {
  if (!pending || pending.id !== id) return null;
  return dailySeed(id, pending.date);
}

export function peekDailyDate(id: GameId): string | null {
  if (!pending || pending.id !== id) return null;
  return pending.date;
}
