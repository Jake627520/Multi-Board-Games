import type { Connect4Move } from "./types";

const FILES = ["a", "b", "c", "d", "e", "f", "g"] as const;

/** 只記欄。a 是最左欄，d 是中欄。列由重力決定。 */
export function toConnect4Notation(move: Connect4Move): string {
  return FILES[move.col] ?? "?";
}
