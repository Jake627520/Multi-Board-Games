import type { ReversiMove } from "./types";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

/** 列 0 為第 1 橫線（盤面上方），所以 (3,2) 是 c4。虛手記成「虛手」。 */
export function toReversiNotation(move: ReversiMove): string {
  if (move.type === "pass") return "虛手";
  const file = FILES[move.col] ?? "?";
  return `${file}${move.row + 1}`;
}
