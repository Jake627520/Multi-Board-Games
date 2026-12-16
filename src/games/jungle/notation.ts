import { ANIMAL_LABEL } from "./board";
import type { JungleMove, JunglePiece } from "./types";

function spot(row: number, col: number): string {
  return `${row},${col}`;
}

/** 例如 `虎 0,0-1,0`。吃子與走子同一種記法，終點就是結果。 */
export function toJungleNotation(move: JungleMove, piece: JunglePiece | null): string {
  const label = piece ? ANIMAL_LABEL[piece.animal] : "?";
  return `${label} ${spot(move.from.row, move.from.col)}-${spot(move.to.row, move.to.col)}`;
}
