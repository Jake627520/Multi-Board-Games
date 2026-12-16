import {
  COLS,
  RANK,
  ROWS,
  cloneBoard,
  denOwner,
  inBounds,
  isRiver,
  trapOwner,
} from "./board";
import type { JungleAnimal, JungleMove, JunglePiece, JunglePlayer, JungleState } from "./types";

const ORTHOGONAL = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

export function opponent(player: JunglePlayer): JunglePlayer {
  return player === "black" ? "red" : "black";
}

export function isWeakened(piece: JunglePiece, row: number, col: number): boolean {
  const owner = trapOwner(row, col);
  return owner !== null && owner !== piece.player;
}

function isOwnDen(player: JunglePlayer, row: number, col: number): boolean {
  return denOwner(row, col) === player;
}

export function isEnemyDen(player: JunglePlayer, row: number, col: number): boolean {
  const owner = denOwner(row, col);
  return owner !== null && owner !== player;
}

/** 水裡只有鼠打鼠。陸上：陷阱把對方降為 0；鼠在陸上能吃象；象不能吃未入陷阱的鼠。 */
export function canCapture(
  attacker: JunglePiece,
  fromRow: number,
  fromCol: number,
  defender: JunglePiece,
  toRow: number,
  toCol: number,
): boolean {
  if (attacker.player === defender.player) return false;
  const fromWater = isRiver(fromRow, fromCol);
  const toWater = isRiver(toRow, toCol);
  if (fromWater || toWater) {
    return (
      fromWater &&
      toWater &&
      attacker.animal === "rat" &&
      defender.animal === "rat"
    );
  }
  if (isWeakened(defender, toRow, toCol)) return true;
  if (isWeakened(attacker, fromRow, fromCol)) return false;
  if (attacker.animal === "rat" && defender.animal === "elephant") return true;
  if (attacker.animal === "elephant" && defender.animal === "rat") return false;
  return RANK[attacker.animal] >= RANK[defender.animal];
}

function ratBlocks(board: (JunglePiece | null)[][], squares: readonly { row: number; col: number }[]): boolean {
  return squares.some((square) => {
    const occupant = board[square.row][square.col];
    return occupant !== null && occupant.animal === "rat";
  });
}

function leapTargets(
  board: (JunglePiece | null)[][],
  row: number,
  col: number,
  animal: JungleAnimal,
): { row: number; col: number }[] {
  if (animal !== "lion" && animal !== "tiger") return [];
  const targets: { row: number; col: number }[] = [];
  if ((row === 2 || row === 6) && (col === 1 || col === 2 || col === 4 || col === 5)) {
    const span = [3, 4, 5].map((spanRow) => ({ row: spanRow, col }));
    if (!ratBlocks(board, span)) targets.push({ row: row === 2 ? 6 : 2, col });
  }
  if (row >= 3 && row <= 5) {
    const across = [
      { from: 0, to: 3, cols: [1, 2] },
      { from: 3, to: 0, cols: [1, 2] },
      { from: 3, to: 6, cols: [4, 5] },
      { from: 6, to: 3, cols: [4, 5] },
    ];
    for (const leap of across) {
      if (col !== leap.from) continue;
      const span = leap.cols.map((spanCol) => ({ row, col: spanCol }));
      if (!ratBlocks(board, span)) targets.push({ row, col: leap.to });
    }
  }
  return targets;
}

function canOccupy(piece: JunglePiece, fromRow: number, fromCol: number, toRow: number, toCol: number, board: (JunglePiece | null)[][]): boolean {
  if (!inBounds(toRow, toCol) || isOwnDen(piece.player, toRow, toCol)) return false;
  if (isRiver(toRow, toCol) && piece.animal !== "rat") return false;
  const target = board[toRow][toCol];
  if (target === null) return true;
  return canCapture(piece, fromRow, fromCol, target, toRow, toCol);
}

function rawMoves(state: JungleState): JungleMove[] {
  const moves: JungleMove[] = [];
  const board = state.board;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const piece = board[row][col];
      if (piece === null || piece.player !== state.currentPlayer) continue;
      const targets: { row: number; col: number }[] = [];
      for (const [dr, dc] of ORTHOGONAL) {
        const toRow = row + dr;
        const toCol = col + dc;
        if (inBounds(toRow, toCol)) targets.push({ row: toRow, col: toCol });
      }
      targets.push(...leapTargets(board, row, col, piece.animal));
      for (const target of targets) {
        if (canOccupy(piece, row, col, target.row, target.col, board)) {
          moves.push({ from: { row, col }, to: target });
        }
      }
    }
  }
  return moves;
}

function winnerInDen(board: (JunglePiece | null)[][]): JunglePlayer | null {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const piece = board[row][col];
      if (piece && isEnemyDen(piece.player, row, col)) return piece.player;
    }
  }
  return null;
}

export function resolvedWinner(state: JungleState): JunglePlayer | null {
  const den = winnerInDen(state.board);
  if (den) return den;
  if (rawMoves(state).length === 0) return opponent(state.currentPlayer);
  return null;
}

export function isGameOver(state: JungleState): boolean {
  return resolvedWinner(state) !== null;
}

export function getWinner(state: JungleState): JunglePlayer | null {
  return resolvedWinner(state);
}

export function getLegalMoves(state: JungleState): JungleMove[] {
  if (winnerInDen(state.board) !== null) return [];
  return rawMoves(state);
}

function sameMove(a: JungleMove, b: JungleMove): boolean {
  return a.from.row === b.from.row && a.from.col === b.from.col && a.to.row === b.to.row && a.to.col === b.to.col;
}

export function applyMove(state: JungleState, move: JungleMove): JungleState {
  if (winnerInDen(state.board) !== null) throw new Error("Illegal move");
  const legal = rawMoves(state);
  if (legal.length === 0 || !legal.some((candidate) => sameMove(candidate, move))) {
    throw new Error("Illegal move");
  }
  const board = cloneBoard(state.board);
  const piece = board[move.from.row][move.from.col];
  if (piece === null) throw new Error("Illegal move");
  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = piece;
  const entered = isEnemyDen(piece.player, move.to.row, move.to.col);
  const nextPlayer = opponent(piece.player);
  const draft: JungleState = {
    board,
    currentPlayer: nextPlayer,
    winner: null,
    moveNumber: state.moveNumber + 1,
  };
  if (entered || rawMoves(draft).length === 0) {
    return { ...draft, winner: piece.player };
  }
  return draft;
}
