import type { JunqiMove } from "./types";

export function toJunqiNotation(move: JunqiMove): string {
  if (move.type === "ready") return "ready";
  if (move.type === "auto-place") return `auto:${move.seed}`;
  if (move.type === "place") return `place:${move.pieceId}:${move.row}${move.col}`;
  if (move.type === "unplace") return `back:${move.row}${move.col}`;
  return `${move.from.row}${move.from.col}-${move.to.row}${move.to.col}`;
}
