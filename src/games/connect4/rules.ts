import { COLS, ROWS, cloneBoard, inBounds } from "./board";
import type { Connect4Move, Connect4Player, Connect4State } from "./types";

const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

export function opponent(player: Connect4Player): Connect4Player {
  return player === "red" ? "black" : "red";
}

/** 該欄最低的空格。滿欄回 null。 */
export function landingRow(board: (Connect4Player | null)[][], col: number): number | null {
  if (col < 0 || col >= COLS) return null;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (board[row][col] === null) return row;
  }
  return null;
}

function countLine(
  board: (Connect4Player | null)[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: Connect4Player,
): number {
  let n = 0;
  let r = row;
  let c = col;
  while (inBounds(r, c) && board[r][c] === player) {
    n += 1;
    r += dr;
    c += dc;
  }
  return n;
}

export function findWinner(board: (Connect4Player | null)[][]): Connect4Player | null {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const player = board[row][col];
      if (player === null) continue;
      for (const [dr, dc] of DIRS) {
        const back = countLine(board, row - dr, col - dc, -dr, -dc, player);
        const forward = countLine(board, row, col, dr, dc, player);
        if (back + forward >= 4) return player;
      }
    }
  }
  return null;
}

export function isBoardFull(board: (Connect4Player | null)[][]): boolean {
  for (let col = 0; col < COLS; col += 1) {
    if (board[0][col] === null) return false;
  }
  return true;
}

export function isGameOver(state: Connect4State): boolean {
  return findWinner(state.board) !== null || isBoardFull(state.board);
}

export function getWinner(state: Connect4State): Connect4Player | null {
  return findWinner(state.board);
}

export function isDraw(state: Connect4State): boolean {
  return isGameOver(state) && getWinner(state) === null;
}

/** 中間欄優先，剪枝與平手時的順序都靠它。 */
const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6] as const;

export function getLegalMoves(state: Connect4State): Connect4Move[] {
  if (isGameOver(state)) return [];
  const moves: Connect4Move[] = [];
  for (const col of COLUMN_ORDER) {
    const row = landingRow(state.board, col);
    if (row !== null) moves.push({ row, col });
  }
  return moves;
}

function sameMove(a: Connect4Move, b: Connect4Move): boolean {
  return a.row === b.row && a.col === b.col;
}

export function applyMove(state: Connect4State, move: Connect4Move): Connect4State {
  if (isGameOver(state)) throw new Error("Illegal move");
  const legal = getLegalMoves(state);
  if (!legal.some((candidate) => sameMove(candidate, move))) {
    throw new Error("Illegal move");
  }
  const board = cloneBoard(state.board);
  board[move.row][move.col] = state.currentPlayer;
  const winner = findWinner(board);
  const draw = winner === null && isBoardFull(board);
  return {
    board,
    currentPlayer: opponent(state.currentPlayer),
    winner,
    isDraw: draw,
    moveNumber: state.moveNumber + 1,
  };
}
