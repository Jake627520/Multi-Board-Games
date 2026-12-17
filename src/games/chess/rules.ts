/**
 * 國際象棋規則自己實作，不引入 chess.js。
 * chess.js 是 BSD-2-Clause，授權可接受，但執行期依賴目前只有 React；
 * 規則放在這個引擎裡，測試可以直接對着局面寫，也不多一個上游。
 *
 * 和局在條件成立時由引擎宣布，不等玩家主張。這是實用簡化：
 * 正式比賽裡三次重複與五十步通常要由行棋方提出。
 */
import type { Position } from "../../core/game/types";
import type {
  ChessBoard,
  ChessColor,
  ChessMove,
  ChessPiece,
  ChessResult,
  PieceKind,
  PromotionKind,
} from "./types";
import type { ChessState } from "./types";

const FILES = "abcdefgh";
const KINDS: readonly PieceKind[] = ["k", "q", "r", "b", "n", "p"];
const PROMOTIONS: readonly PromotionKind[] = ["q", "r", "b", "n"];
const KNIGHT = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
] as const;
const KING = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;

export function opponent(color: ChessColor): ChessColor {
  return color === "white" ? "black" : "white";
}

export function squareName(pos: Position): string {
  return `${FILES[pos.col] ?? "?"}${8 - pos.row}`;
}

function onBoard(row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < 8 && col < 8;
}

function at(board: ChessBoard, row: number, col: number): ChessPiece | null {
  if (!onBoard(row, col)) return null;
  return board[row]?.[col] ?? null;
}

export function cloneBoard(board: ChessBoard): (ChessPiece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { color: cell.color, kind: cell.kind } : null)));
}

function fenPlacement(board: ChessBoard): string {
  const ranks: string[] = [];
  for (let row = 0; row < 8; row += 1) {
    let empty = 0;
    let rank = "";
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row]?.[col] ?? null;
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        rank += String(empty);
        empty = 0;
      }
      const letter = piece.kind;
      rank += piece.color === "white" ? letter.toUpperCase() : letter;
    }
    if (empty > 0) rank += String(empty);
    ranks.push(rank);
  }
  return ranks.join("/");
}

export function positionKey(state: Pick<ChessState, "board" | "currentPlayer" | "castling" | "ep">): string {
  const side = state.currentPlayer === "white" ? "w" : "b";
  const ep = state.ep ? squareName(state.ep) : "-";
  return `${fenPlacement(state.board)} ${side} ${state.castling} ${ep}`;
}

function repetitions(state: ChessState): number {
  const key = positionKey(state);
  let count = 0;
  for (const item of state.history) {
    if (item === key) count += 1;
  }
  return count;
}

export function isSquareAttacked(board: ChessBoard, row: number, col: number, by: ChessColor): boolean {
  const pawnRow = by === "white" ? row + 1 : row - 1;
  for (const dc of [-1, 1]) {
    const pawn = at(board, pawnRow, col + dc);
    if (pawn && pawn.color === by && pawn.kind === "p") return true;
  }
  for (const [dr, dc] of KNIGHT) {
    const piece = at(board, row + dr, col + dc);
    if (piece && piece.color === by && piece.kind === "n") return true;
  }
  for (const [dr, dc] of KING) {
    const piece = at(board, row + dr, col + dc);
    if (piece && piece.color === by && piece.kind === "k") return true;
  }
  for (const [dr, dc] of KING) {
    let r = row + dr;
    let c = col + dc;
    while (onBoard(r, c)) {
      const piece = at(board, r, c);
      if (piece) {
        if (piece.color === by) {
          const diagonal = dr !== 0 && dc !== 0;
          if (piece.kind === "q") return true;
          if (piece.kind === "r" && !diagonal) return true;
          if (piece.kind === "b" && diagonal) return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return false;
}

function findKing(board: ChessBoard, color: ChessColor): Position | null {
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row]?.[col];
      if (piece && piece.color === color && piece.kind === "k") return { row, col };
    }
  }
  return null;
}

export function kingInCheck(board: ChessBoard, color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.row, king.col, opponent(color));
}

function pushPawn(
  moves: ChessMove[],
  from: Position,
  to: Position,
  promotion: boolean,
): void {
  if (!promotion) {
    moves.push({ from, to });
    return;
  }
  for (const kind of PROMOTIONS) moves.push({ from, to, promotion: kind });
}

function pseudoMoves(state: ChessState): ChessMove[] {
  const moves: ChessMove[] = [];
  const { board, currentPlayer } = state;
  const dir = currentPlayer === "white" ? -1 : 1;
  const startRow = currentPlayer === "white" ? 6 : 1;
  const lastRow = currentPlayer === "white" ? 0 : 7;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row]?.[col];
      if (!piece || piece.color !== currentPlayer) continue;
      const from = { row, col };
      if (piece.kind === "p") {
        const one = row + dir;
        if (onBoard(one, col) && !board[one]?.[col]) {
          pushPawn(moves, from, { row: one, col }, one === lastRow);
          const two = row + dir * 2;
          if (row === startRow && onBoard(two, col) && !board[two]?.[col]) {
            moves.push({ from, to: { row: two, col } });
          }
        }
        for (const dc of [-1, 1]) {
          const targetCol = col + dc;
          if (!onBoard(one, targetCol)) continue;
          const target = board[one]?.[targetCol];
          if (target && target.color !== currentPlayer) {
            pushPawn(moves, from, { row: one, col: targetCol }, one === lastRow);
          }
          if (state.ep && state.ep.row === one && state.ep.col === targetCol) {
            moves.push({ from, to: { row: one, col: targetCol } });
          }
        }
        continue;
      }
      if (piece.kind === "n" || piece.kind === "k") {
        const deltas = piece.kind === "n" ? KNIGHT : KING;
        for (const [dr, dc] of deltas) {
          const r = row + dr;
          const c = col + dc;
          if (!onBoard(r, c)) continue;
          const target = board[r]?.[c];
          if (target && target.color === currentPlayer) continue;
          moves.push({ from, to: { row: r, col: c } });
        }
        continue;
      }
      const rays =
        piece.kind === "b"
          ? KING.filter(([dr, dc]) => dr !== 0 && dc !== 0)
          : piece.kind === "r"
            ? KING.filter(([dr, dc]) => dr === 0 || dc === 0)
            : KING;
      for (const [dr, dc] of rays) {
        let r = row + dr;
        let c = col + dc;
        while (onBoard(r, c)) {
          const target = board[r]?.[c];
          if (target && target.color === currentPlayer) break;
          moves.push({ from, to: { row: r, col: c } });
          if (target) break;
          r += dr;
          c += dc;
        }
      }
    }
  }

  addCastling(state, moves);
  return moves;
}

function addCastling(state: ChessState, moves: ChessMove[]): void {
  const { board, currentPlayer, castling } = state;
  const row = currentPlayer === "white" ? 7 : 0;
  const kingSide = currentPlayer === "white" ? "K" : "k";
  const queenSide = currentPlayer === "white" ? "Q" : "q";
  const king = board[row]?.[4];
  if (!king || king.kind !== "k" || king.color !== currentPlayer) return;
  if (kingInCheck(board, currentPlayer)) return;
  if (castling.includes(kingSide) && !board[row]?.[5] && !board[row]?.[6]) {
    const rook = board[row]?.[7];
    if (rook && rook.kind === "r" && rook.color === currentPlayer) {
      if (!isSquareAttacked(board, row, 5, opponent(currentPlayer)) && !isSquareAttacked(board, row, 6, opponent(currentPlayer))) {
        moves.push({ from: { row, col: 4 }, to: { row, col: 6 } });
      }
    }
  }
  if (castling.includes(queenSide) && !board[row]?.[1] && !board[row]?.[2] && !board[row]?.[3]) {
    const rook = board[row]?.[0];
    if (rook && rook.kind === "r" && rook.color === currentPlayer) {
      if (!isSquareAttacked(board, row, 3, opponent(currentPlayer)) && !isSquareAttacked(board, row, 2, opponent(currentPlayer))) {
        moves.push({ from: { row, col: 4 }, to: { row, col: 2 } });
      }
    }
  }
}

function stripRights(castling: string, drop: string): string {
  const next = [...castling].filter((token) => token !== drop && token !== "-").join("");
  const ordered = [..."KQkq"].filter((token) => next.includes(token)).join("");
  return ordered === "" ? "-" : ordered;
}

function updateCastling(castling: string, piece: ChessPiece, from: Position, to: Position, captured: ChessPiece | null): string {
  let rights = castling;
  if (piece.kind === "k") {
    rights = piece.color === "white" ? stripRights(stripRights(rights, "K"), "Q") : stripRights(stripRights(rights, "k"), "q");
  }
  if (piece.kind === "r") {
    if (from.row === 7 && from.col === 7) rights = stripRights(rights, "K");
    if (from.row === 7 && from.col === 0) rights = stripRights(rights, "Q");
    if (from.row === 0 && from.col === 7) rights = stripRights(rights, "k");
    if (from.row === 0 && from.col === 0) rights = stripRights(rights, "q");
  }
  if (captured?.kind === "r") {
    if (to.row === 7 && to.col === 7) rights = stripRights(rights, "K");
    if (to.row === 7 && to.col === 0) rights = stripRights(rights, "Q");
    if (to.row === 0 && to.col === 7) rights = stripRights(rights, "k");
    if (to.row === 0 && to.col === 0) rights = stripRights(rights, "q");
  }
  return rights;
}

export function applyUnchecked(state: ChessState, move: ChessMove): ChessState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.row]?.[move.from.col];
  if (!piece) throw new Error("Illegal move");
  const captured = board[move.to.row]?.[move.to.col] ?? null;
  const epCapture =
    piece.kind === "p" && state.ep !== null && move.to.row === state.ep.row && move.to.col === state.ep.col;
  board[move.to.row][move.to.col] = piece.kind === "p" && move.promotion ? { color: piece.color, kind: move.promotion } : piece;
  board[move.from.row][move.from.col] = null;
  if (epCapture) {
    const capRow = piece.color === "white" ? move.to.row + 1 : move.to.row - 1;
    board[capRow][move.to.col] = null;
  }
  if (piece.kind === "k" && Math.abs(move.to.col - move.from.col) === 2) {
    const rookFrom = move.to.col === 6 ? 7 : 0;
    const rookTo = move.to.col === 6 ? 5 : 3;
    board[move.from.row][rookTo] = board[move.from.row][rookFrom] ?? null;
    board[move.from.row][rookFrom] = null;
  }

  let ep: Position | null = null;
  if (piece.kind === "p" && Math.abs(move.to.row - move.from.row) === 2) {
    ep = { row: (move.from.row + move.to.row) / 2, col: move.from.col };
  }
  const castling = updateCastling(state.castling, piece, move.from, move.to, epCapture ? { color: opponent(piece.color), kind: "p" } : captured);
  const draft: ChessState = {
    board,
    currentPlayer: opponent(piece.color),
    castling,
    ep,
    halfmove: piece.kind === "p" || captured || epCapture ? 0 : state.halfmove + 1,
    fullmove: piece.color === "black" ? state.fullmove + 1 : state.fullmove,
    history: state.history,
  };
  if (ep && !epCanBeCaptured(draft, piece.color, ep)) {
    ep = null;
  }
  const settled: ChessState = { ...draft, ep };
  const key = positionKey(settled);
  return { ...settled, history: [...state.history, key] };
}

function epCanBeCaptured(state: ChessState, mover: ChessColor, ep: Position): boolean {
  const enemy = opponent(mover);
  const landRow = mover === "white" ? ep.row - 1 : ep.row + 1;
  for (const dc of [-1, 1]) {
    const col = ep.col + dc;
    const pawn = at(state.board, landRow, col);
    if (!pawn || pawn.color !== enemy || pawn.kind !== "p") continue;
    const moved = applyUnchecked(
      { ...state, currentPlayer: enemy, ep, history: state.history },
      { from: { row: landRow, col }, to: ep },
    );
    if (!kingInCheck(moved.board, enemy)) return true;
  }
  return false;
}

function leavesKingSafe(state: ChessState, move: ChessMove): boolean {
  const next = applyUnchecked(state, move);
  return !kingInCheck(next.board, state.currentPlayer);
}

function legalMovesIgnoringDraws(state: ChessState): ChessMove[] {
  return pseudoMoves(state).filter((move) => leavesKingSafe(state, move));
}

function insufficient(state: ChessState): boolean {
  const bishops: boolean[] = [];
  let minors = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row]?.[col];
      if (!piece || piece.kind === "k") continue;
      if (piece.kind === "p" || piece.kind === "q" || piece.kind === "r") return false;
      minors += 1;
      if (piece.kind === "b") bishops.push((row + col) % 2 === 0);
      if (minors > 2) return false;
    }
  }
  if (minors === 0) return true;
  if (minors === 1) return true;
  return bishops.length === 2 && bishops[0] === bishops[1];
}

function drawBeforeMoves(state: ChessState): boolean {
  return state.halfmove >= 100 || repetitions(state) >= 3 || insufficient(state);
}

export function getLegalMoves(state: ChessState): ChessMove[] {
  if (drawBeforeMoves(state)) return [];
  return legalMovesIgnoringDraws(state);
}

export function chessResult(state: ChessState): ChessResult {
  const inCheck = kingInCheck(state.board, state.currentPlayer);
  if (state.halfmove >= 100) return { over: true, winner: null, reason: "fifty-move" };
  if (repetitions(state) >= 3) return { over: true, winner: null, reason: "repetition" };
  if (insufficient(state)) return { over: true, winner: null, reason: "insufficient" };
  if (legalMovesIgnoringDraws(state).length > 0) return { over: false, inCheck };
  if (inCheck) return { over: true, winner: opponent(state.currentPlayer), reason: "checkmate" };
  return { over: true, winner: null, reason: "stalemate" };
}

export function isGameOver(state: ChessState): boolean {
  return chessResult(state).over;
}

export function getWinner(state: ChessState): ChessColor | null {
  const result = chessResult(state);
  return result.over ? result.winner : null;
}

export function sameChessMove(a: ChessMove, b: ChessMove): boolean {
  return a.from.row === b.from.row && a.from.col === b.from.col && a.to.row === b.to.row && a.to.col === b.to.col && a.promotion === b.promotion;
}

export function applyMove(state: ChessState, move: ChessMove): ChessState {
  if (!getLegalMoves(state).some((candidate) => sameChessMove(candidate, move))) {
    throw new Error("Illegal move");
  }
  return applyUnchecked(state, move);
}

function emptyBoard(): (ChessPiece | null)[][] {
  return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}

function backRank(color: ChessColor): ChessPiece[] {
  const kinds: PieceKind[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  return kinds.map((kind) => ({ color, kind }));
}

export function createInitialState(): ChessState {
  const board = emptyBoard();
  board[0] = backRank("black");
  board[1] = Array.from({ length: 8 }, () => ({ color: "black" as const, kind: "p" as const }));
  board[6] = Array.from({ length: 8 }, () => ({ color: "white" as const, kind: "p" as const }));
  board[7] = backRank("white");
  const draft: ChessState = {
    board,
    currentPlayer: "white",
    castling: "KQkq",
    ep: null,
    halfmove: 0,
    fullmove: 1,
    history: [],
  };
  return { ...draft, history: [positionKey(draft)] };
}

export function pieceFromLetter(letter: string): ChessPiece | null {
  const kind = letter.toLowerCase();
  if (!KINDS.includes(kind as PieceKind)) return null;
  return { color: letter === kind ? "black" : "white", kind: kind as PieceKind };
}

export { KINDS };
