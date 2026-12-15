import type { ReversiPlayer } from "../../src/games/reversi/types";

/** "." empty, "B" black, "W" white. Eight rows of eight. */
export function boardFrom(rows: readonly string[]): (ReversiPlayer | null)[][] {
  if (rows.length !== 8) throw new Error(`expected 8 rows, got ${rows.length}`);
  return rows.map((row, r) => {
    if (row.length !== 8) throw new Error(`row ${r} must have 8 cells`);
    return [...row].map((cell) => {
      if (cell === ".") return null;
      if (cell === "B") return "black";
      if (cell === "W") return "white";
      throw new Error(`bad cell "${cell}"`);
    });
  });
}
