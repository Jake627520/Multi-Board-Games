import { cellById } from "./board";
import type { CheckersMove } from "./types";

function spot(id: number): string {
  const cell = cellById(id);
  return `${cell.row},${cell.col}`;
}

/** 例如 `13,0-12,4`。連跳會把中間落點也寫出來。 */
export function toCheckersNotation(move: CheckersMove): string {
  return [spot(move.from), ...move.path.map(spot)].join("-");
}
