import type { CheckersPlayer, CheckersState } from "./types";

/**
 * 標準六角星。列內 x 間隔 2，相鄰列錯開 1，
 * 所以 (x, y) 的六鄰是 (x±2, y) 與 (x±1, y±1)。
 * 列長 1,2,3,4,13,12,11,10,9,10,11,12,13,4,3,2,1，共 121 洞。
 */
const ROW_X: readonly (readonly number[])[] = [
  [0],
  [-1, 1],
  [-2, 0, 2],
  [-3, -1, 1, 3],
  [-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12],
  [-11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11],
  [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10],
  [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9],
  [-8, -6, -4, -2, 0, 2, 4, 6, 8],
  [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9],
  [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10],
  [-11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11],
  [-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12],
  [-3, -1, 1, 3],
  [-2, 0, 2],
  [-1, 1],
  [0],
];

export const HOLE_COUNT = 121;

export interface StarCell {
  readonly id: number;
  readonly row: number;
  readonly col: number;
  readonly x: number;
  readonly y: number;
  readonly q: number;
  readonly r: number;
}

function axial(x: number, y: number): { q: number; r: number } {
  return { q: (x + y) / 2 - 4, r: (y - x) / 2 - 4 };
}

export const CELLS: readonly StarCell[] = ROW_X.flatMap((xs, row) =>
  xs.map((x, col) => {
    const { q, r } = axial(x, row);
    return { id: -1, row, col, x, y: row, q, r };
  }),
).map((cell, id) => ({ ...cell, id }));

const BY_XY = new Map<string, number>(CELLS.map((cell) => [`${cell.x},${cell.y}`, cell.id]));
const BY_RC = new Map<string, number>(CELLS.map((cell) => [`${cell.row},${cell.col}`, cell.id]));

const NEIGHBOR_DELTAS = [
  [2, 0],
  [-2, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

export const NEIGHBORS: readonly (readonly number[])[] = CELLS.map((cell) => {
  const ids: number[] = [];
  for (const [dx, dy] of NEIGHBOR_DELTAS) {
    const id = BY_XY.get(`${cell.x + dx},${cell.y + dy}`);
    if (id !== undefined) ids.push(id);
  }
  return ids;
});

/** 上角：黑方起點、紅方目標。下角相反。 */
export const TOP_CORNER: readonly number[] = CELLS.filter((cell) => cell.row <= 3).map((cell) => cell.id);
export const BOTTOM_CORNER: readonly number[] = CELLS.filter((cell) => cell.row >= 13).map((cell) => cell.id);

export const RED_HOME: readonly number[] = BOTTOM_CORNER;
export const BLACK_HOME: readonly number[] = TOP_CORNER;
export const RED_GOAL: readonly number[] = TOP_CORNER;
export const BLACK_GOAL: readonly number[] = BOTTOM_CORNER;

/** 紅方要靠近的尖（最上洞），黑方要靠近的尖（最下洞）。 */
export const RED_TIP = BY_RC.get("0,0")!;
export const BLACK_TIP = BY_RC.get("16,0")!;

export function cellById(id: number): StarCell {
  const cell = CELLS[id];
  if (!cell) throw new Error(`Unknown Chinese Checkers hole ${id}`);
  return cell;
}

export function cellId(row: number, col: number): number | null {
  return BY_RC.get(`${row},${col}`) ?? null;
}

export function hexDistance(a: number, b: number): number {
  const left = cellById(a);
  const right = cellById(b);
  const dq = left.q - right.q;
  const dr = left.r - right.r;
  const ds = -dq - dr;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}

/** 跳過 over 之後的落點。over 必須與 from 相鄰，落點必須在棋盤上。 */
export function jumpLanding(from: number, over: number): number | null {
  const start = cellById(from);
  const mid = cellById(over);
  return BY_XY.get(`${2 * mid.x - start.x},${2 * mid.y - start.y}`) ?? null;
}

export function createEmptyHoles(): (CheckersPlayer | null)[] {
  return Array<CheckersPlayer | null>(HOLE_COUNT).fill(null);
}

export function cloneHoles(holes: readonly (CheckersPlayer | null)[]): (CheckersPlayer | null)[] {
  return [...holes];
}

/** 紅在下角、黑在上角，紅先。兩邊各十子。 */
export function createInitialState(): CheckersState {
  const holes = createEmptyHoles();
  for (const id of RED_HOME) holes[id] = "red";
  for (const id of BLACK_HOME) holes[id] = "black";
  return {
    holes,
    currentPlayer: "red",
    winner: null,
    moveNumber: 1,
  };
}
