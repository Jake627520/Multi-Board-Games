import type { ReversiPlayer, ReversiState } from "./types";

export const BOARD_SIZE = 8;

export function createEmptyBoard(): (ReversiPlayer | null)[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array<ReversiPlayer | null>(BOARD_SIZE).fill(null),
  );
}

export function cloneBoard(
  board: (ReversiPlayer | null)[][],
): (ReversiPlayer | null)[][] {
  return board.map((row) => [...row]);
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

/**
 * 標準開局：上為第 1 列。d4 白、e4 黑、d5 黑、e5 白，黑先。
 * 黑子在東北－西南對角，與一般黑白棋／Reversi 開局相同。
 */
export function createInitialState(): ReversiState {
  const board = createEmptyBoard();
  board[3][3] = "white";
  board[3][4] = "black";
  board[4][3] = "black";
  board[4][4] = "white";
  return {
    board,
    currentPlayer: "black",
    winner: null,
    isDraw: false,
    moveNumber: 1,
  };
}
