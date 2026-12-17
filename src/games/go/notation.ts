import type { GoMove } from "./types";

export function toGoNotation(move: GoMove): string {
  if (move.type === "pass") return "pass";
  const file = "abcdefghi"[move.col] ?? "?";
  return `${file}${9 - move.row}`;
}
