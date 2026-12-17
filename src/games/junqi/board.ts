import type { Position } from "../../core/game/types";
import type { JunqiPlayer } from "./types";
import { JUNQI_COLS, JUNQI_ROWS } from "./types";

export const JUNQI_CAMPS = new Set(["2,1", "2,3", "3,2", "4,1", "4,3", "7,1", "7,3", "8,2", "9,1", "9,3"]);
export const JUNQI_HQ = new Set(["0,1", "0,3", "11,1", "11,3"]);

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function isCamp(row: number, col: number): boolean {
  return JUNQI_CAMPS.has(cellKey(row, col));
}

export function isHeadquarters(row: number, col: number): boolean {
  return JUNQI_HQ.has(cellKey(row, col));
}

export function onBoard(row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < JUNQI_ROWS && col < JUNQI_COLS;
}

export function homeRows(player: JunqiPlayer): [number, number] {
  return player === "red" ? [0, 5] : [6, 11];
}

export function isHome(player: JunqiPlayer, row: number): boolean {
  const [start, end] = homeRows(player);
  return row >= start && row <= end;
}

export function isFrontRow(player: JunqiPlayer, row: number): boolean {
  return player === "red" ? row === 5 : row === 6;
}

export function isMineRow(player: JunqiPlayer, row: number): boolean {
  return player === "red" ? row === 0 || row === 1 : row === 10 || row === 11;
}

export function deploymentSquares(player: JunqiPlayer): Position[] {
  const squares: Position[] = [];
  const [start, end] = homeRows(player);
  for (let row = start; row <= end; row += 1) {
    for (let col = 0; col < JUNQI_COLS; col += 1) {
      if (!isCamp(row, col)) squares.push({ row, col });
    }
  }
  return squares;
}

function railEdge(a: Position, b: Position): string {
  const swap = a.row > b.row || (a.row === b.row && a.col > b.col);
  const left = swap ? b : a;
  const right = swap ? a : b;
  return `${left.row},${left.col}>${right.row},${right.col}`;
}

function buildRail(): Set<string> {
  const edges = new Set<string>();
  const add = (r1: number, c1: number, r2: number, c2: number) => {
    edges.add(railEdge({ row: r1, col: c1 }, { row: r2, col: c2 }));
  };
  for (const row of [1, 5, 6, 10]) {
    for (let col = 0; col < JUNQI_COLS - 1; col += 1) add(row, col, row, col + 1);
  }
  for (const col of [0, 4]) {
    for (let row = 1; row < 10; row += 1) add(row, col, row + 1, col);
  }
  add(1, 2, 2, 2);
  add(4, 2, 5, 2);
  add(5, 2, 6, 2);
  add(6, 2, 7, 2);
  add(9, 2, 10, 2);
  return edges;
}

const RAIL = buildRail();

export function hasRailway(from: Position, to: Position): boolean {
  return RAIL.has(railEdge(from, to));
}

export function railwayNeighbors(row: number, col: number): Position[] {
  const from = { row, col };
  const found: Position[] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const to = { row: row + dr, col: col + dc };
    if (onBoard(to.row, to.col) && hasRailway(from, to)) found.push(to);
  }
  return found;
}

/** 小路：正交相鄰；斜向只在其中一格是行營時連上。 */
export function roadNeighbors(row: number, col: number): Position[] {
  const found: Position[] = [];
  const camp = isCamp(row, col);
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (!onBoard(r, c)) continue;
      if (dr !== 0 && dc !== 0 && !camp && !isCamp(r, c)) continue;
      found.push({ row: r, col: c });
    }
  }
  return found;
}
