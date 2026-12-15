import { BOARD_SIZE, cloneBoard, inBounds } from "./board";
import type { ReversiMove, ReversiPlayer, ReversiState } from "./types";

const DIRECTIONS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;

export function opponent(player: ReversiPlayer): ReversiPlayer {
  return player === "black" ? "white" : "black";
}

export function countDiscs(board: (ReversiPlayer | null)[][]): {
  black: number;
  white: number;
} {
  let black = 0;
  let white = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === "black") black += 1;
      else if (cell === "white") white += 1;
    }
  }
  return { black, white };
}

/** 從空位出發，八個方向裡能被這手翻面的對方棋子。翻不到任何子就是非法落子。 */
export function flipsFor(
  board: (ReversiPlayer | null)[][],
  row: number,
  col: number,
  player: ReversiPlayer,
): { row: number; col: number }[] {
  if (!inBounds(row, col) || board[row][col] !== null) return [];
  const other = opponent(player);
  const flipped: { row: number; col: number }[] = [];
  for (const [dr, dc] of DIRECTIONS) {
    const line: { row: number; col: number }[] = [];
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c) && board[r][c] === other) {
      line.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
    if (line.length > 0 && inBounds(r, c) && board[r][c] === player) {
      flipped.push(...line);
    }
  }
  return flipped;
}

export function placementMoves(
  board: (ReversiPlayer | null)[][],
  player: ReversiPlayer,
): ReversiMove[] {
  const moves: ReversiMove[] = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (flipsFor(board, row, col, player).length > 0) {
        moves.push({ type: "place", row, col });
      }
    }
  }
  return moves;
}

function hasPlacement(board: (ReversiPlayer | null)[][], player: ReversiPlayer): boolean {
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (flipsFor(board, row, col, player).length > 0) return true;
    }
  }
  return false;
}

export function isGameOver(state: ReversiState): boolean {
  return !hasPlacement(state.board, "black") && !hasPlacement(state.board, "white");
}

export function getWinner(state: ReversiState): ReversiPlayer | null {
  if (!isGameOver(state)) return null;
  const { black, white } = countDiscs(state.board);
  if (black > white) return "black";
  if (white > black) return "white";
  return null;
}

export function getLegalMoves(state: ReversiState): ReversiMove[] {
  if (isGameOver(state)) return [];
  const own = placementMoves(state.board, state.currentPlayer);
  if (own.length > 0) return own;
  return [{ type: "pass" }];
}

function sameMove(a: ReversiMove, b: ReversiMove): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "pass" || b.type === "pass") return a.type === b.type;
  return a.row === b.row && a.col === b.col;
}

function withOutcome(
  board: (ReversiPlayer | null)[][],
  currentPlayer: ReversiPlayer,
  moveNumber: number,
): ReversiState {
  const next = { board, currentPlayer, winner: null, isDraw: false, moveNumber };
  if (!isGameOver(next)) return next;
  const winner = getWinner(next);
  return { ...next, winner, isDraw: winner === null };
}

export function applyMove(state: ReversiState, move: ReversiMove): ReversiState {
  if (isGameOver(state)) throw new Error("Illegal move");
  const legal = getLegalMoves(state);
  if (!legal.some((candidate) => sameMove(candidate, move))) {
    throw new Error("Illegal move");
  }

  if (move.type === "pass") {
    return withOutcome(cloneBoard(state.board), opponent(state.currentPlayer), state.moveNumber + 1);
  }

  const board = cloneBoard(state.board);
  const flips = flipsFor(board, move.row, move.col, state.currentPlayer);
  board[move.row][move.col] = state.currentPlayer;
  for (const flip of flips) board[flip.row][flip.col] = state.currentPlayer;
  return withOutcome(board, opponent(state.currentPlayer), state.moveNumber + 1);
}
