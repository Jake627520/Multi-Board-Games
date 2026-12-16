import type { Connect4Player, Connect4State } from "./types";

export const ROWS = 6;
export const COLS = 7;

export function createEmptyBoard(): (Connect4Player | null)[][] {
  return Array.from({ length: ROWS }, () => Array<Connect4Player | null>(COLS).fill(null));
}

export function cloneBoard(board: (Connect4Player | null)[][]): (Connect4Player | null)[][] {
  return board.map((row) => [...row]);
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

/** 空盤，紅先。第 0 列在畫面上緣，棋子往第 5 列掉。 */
export function createInitialState(): Connect4State {
  return {
    board: createEmptyBoard(),
    currentPlayer: "red",
    winner: null,
    isDraw: false,
    moveNumber: 1,
  };
}
