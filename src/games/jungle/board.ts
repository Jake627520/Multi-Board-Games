import type { JungleAnimal, JunglePiece, JunglePlayer, JungleState } from "./types";

export const ROWS = 9;
export const COLS = 7;

export const RANK: Record<JungleAnimal, number> = {
  rat: 1,
  cat: 2,
  dog: 3,
  wolf: 4,
  leopard: 5,
  tiger: 6,
  lion: 7,
  elephant: 8,
};

export const ANIMAL_LABEL: Record<JungleAnimal, string> = {
  rat: "鼠",
  cat: "貓",
  dog: "狗",
  wolf: "狼",
  leopard: "豹",
  tiger: "虎",
  lion: "獅",
  elephant: "象",
};

export const DENS: Record<JunglePlayer, { readonly row: number; readonly col: number }> = {
  black: { row: 0, col: 3 },
  red: { row: 8, col: 3 },
};

export const TRAPS: Record<JunglePlayer, readonly { readonly row: number; readonly col: number }[]> = {
  black: [
    { row: 0, col: 2 },
    { row: 0, col: 4 },
    { row: 1, col: 3 },
  ],
  red: [
    { row: 8, col: 2 },
    { row: 8, col: 4 },
    { row: 7, col: 3 },
  ],
};

const RIVER_KEYS = new Set<string>();
for (const row of [3, 4, 5]) {
  for (const col of [1, 2, 4, 5]) RIVER_KEYS.add(`${row},${col}`);
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

export function isRiver(row: number, col: number): boolean {
  return RIVER_KEYS.has(`${row},${col}`);
}

export function denOwner(row: number, col: number): JunglePlayer | null {
  if (row === DENS.black.row && col === DENS.black.col) return "black";
  if (row === DENS.red.row && col === DENS.red.col) return "red";
  return null;
}

export function trapOwner(row: number, col: number): JunglePlayer | null {
  if (TRAPS.black.some((square) => square.row === row && square.col === col)) return "black";
  if (TRAPS.red.some((square) => square.row === row && square.col === col)) return "red";
  return null;
}

export function createEmptyBoard(): (JunglePiece | null)[][] {
  return Array.from({ length: ROWS }, () => Array<JunglePiece | null>(COLS).fill(null));
}

export function cloneBoard(board: (JunglePiece | null)[][]): (JunglePiece | null)[][] {
  return board.map((row) => [...row]);
}

function piece(player: JunglePlayer, animal: JungleAnimal): JunglePiece {
  return { player, animal };
}

/**
 * 標準開局，上下對調 180 度。
 * 黑（上、先手）：虎、穴、獅；紅（下）：獅、穴、虎。
 */
export function createInitialState(): JungleState {
  const board = createEmptyBoard();
  board[0][0] = piece("black", "tiger");
  board[0][6] = piece("black", "lion");
  board[1][1] = piece("black", "cat");
  board[1][5] = piece("black", "dog");
  board[2][0] = piece("black", "elephant");
  board[2][2] = piece("black", "wolf");
  board[2][4] = piece("black", "leopard");
  board[2][6] = piece("black", "rat");

  board[6][0] = piece("red", "rat");
  board[6][2] = piece("red", "leopard");
  board[6][4] = piece("red", "wolf");
  board[6][6] = piece("red", "elephant");
  board[7][1] = piece("red", "dog");
  board[7][5] = piece("red", "cat");
  board[8][0] = piece("red", "lion");
  board[8][6] = piece("red", "tiger");

  return {
    board,
    currentPlayer: "black",
    winner: null,
    moveNumber: 1,
  };
}
