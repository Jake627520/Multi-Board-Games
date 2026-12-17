/**
 * 9 路圍棋，採用 Tromp-Taylor / 中國規則的實用組合：
 * - 黑先
 * - 不能自殺（下子後自己的一塊沒氣，且沒有提子）
 * - 位置超劫：棋子配置不得與先前任何一手之後的配置相同（含簡單劫）
 * - 連續棄權兩次終局
 * - 中國規則面積計分：子數加上只與自己相鄰的空點。貼目 7.5 給白，所以不會和
 * - 沒有自動判斷死子。終局前應把死子提掉。這是 Tromp-Taylor 的簡化
 */
import type { GoBoard, GoColor, GoMove, GoScore, GoState } from "./types";
import { GO_KOMI, GO_SIZE } from "./types";

export function opponent(color: GoColor): GoColor {
  return color === "black" ? "white" : "black";
}

function cloneBoard(board: GoBoard): (GoColor | null)[][] {
  return board.map((row) => [...row]);
}

export function boardKey(board: GoBoard): string {
  let key = "";
  for (const row of board) {
    for (const cell of row) key += cell === "black" ? "b" : cell === "white" ? "w" : ".";
  }
  return key;
}

function neighbors(row: number, col: number): { row: number; col: number }[] {
  const found: { row: number; col: number }[] = [];
  if (row > 0) found.push({ row: row - 1, col });
  if (row + 1 < GO_SIZE) found.push({ row: row + 1, col });
  if (col > 0) found.push({ row, col: col - 1 });
  if (col + 1 < GO_SIZE) found.push({ row, col: col + 1 });
  return found;
}

function groupAt(board: GoBoard, row: number, col: number): { stones: { row: number; col: number }[]; liberties: number } {
  const color = board[row]?.[col];
  if (!color) return { stones: [], liberties: 0 };
  const stones: { row: number; col: number }[] = [];
  const seen = new Set<string>();
  const libs = new Set<string>();
  const stack = [{ row, col }];
  seen.add(`${row},${col}`);
  while (stack.length > 0) {
    const current = stack.pop() as { row: number; col: number };
    stones.push(current);
    for (const next of neighbors(current.row, current.col)) {
      const id = `${next.row},${next.col}`;
      const cell = board[next.row]?.[next.col] ?? null;
      if (cell === null) libs.add(id);
      else if (cell === color && !seen.has(id)) {
        seen.add(id);
        stack.push(next);
      }
    }
  }
  return { stones, liberties: libs.size };
}

export function scorePosition(board: GoBoard): { black: number; white: number } {
  let black = 0;
  let white = 0;
  const seen = new Set<string>();
  for (let row = 0; row < GO_SIZE; row += 1) {
    for (let col = 0; col < GO_SIZE; col += 1) {
      const cell = board[row]?.[col] ?? null;
      if (cell === "black") black += 1;
      if (cell === "white") white += 1;
      if (cell !== null || seen.has(`${row},${col}`)) continue;
      const region: { row: number; col: number }[] = [];
      const borders = new Set<GoColor>();
      const stack = [{ row, col }];
      seen.add(`${row},${col}`);
      while (stack.length > 0) {
        const current = stack.pop() as { row: number; col: number };
        region.push(current);
        for (const next of neighbors(current.row, current.col)) {
          const id = `${next.row},${next.col}`;
          const value = board[next.row]?.[next.col] ?? null;
          if (value === null && !seen.has(id)) {
            seen.add(id);
            stack.push(next);
          } else if (value) borders.add(value);
        }
      }
      if (borders.size === 1 && borders.has("black")) black += region.length;
      if (borders.size === 1 && borders.has("white")) white += region.length;
    }
  }
  return { black, white };
}

function finish(state: GoState): GoState {
  const area = scorePosition(state.board);
  const score: GoScore = {
    black: area.black,
    white: area.white,
    komi: GO_KOMI,
    winner: area.black > area.white + GO_KOMI ? "black" : "white",
  };
  return { ...state, phase: "over", passes: 2, score, winner: score.winner };
}

export function sameGoMove(a: GoMove, b: GoMove): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "pass" || b.type === "pass") return a.type === b.type;
  return a.row === b.row && a.col === b.col;
}

function place(state: GoState, row: number, col: number): GoState | null {
  if (state.board[row]?.[col]) return null;
  const board = cloneBoard(state.board);
  board[row][col] = state.currentPlayer;
  for (const next of neighbors(row, col)) {
    const cell = board[next.row]?.[next.col];
    if (cell && cell !== state.currentPlayer && groupAt(board, next.row, next.col).liberties === 0) {
      for (const stone of groupAt(board, next.row, next.col).stones) board[stone.row][stone.col] = null;
    }
  }
  if (groupAt(board, row, col).liberties === 0) return null;
  const key = boardKey(board);
  if (state.seen.includes(key)) return null;
  return {
    board,
    currentPlayer: opponent(state.currentPlayer),
    passes: 0,
    seen: [...state.seen, key],
    phase: "playing",
    score: null,
    winner: null,
    moveNumber: state.moveNumber + 1,
  };
}

export function getLegalMoves(state: GoState): GoMove[] {
  if (state.phase !== "playing") return [];
  const moves: GoMove[] = [];
  for (let row = 0; row < GO_SIZE; row += 1) {
    for (let col = 0; col < GO_SIZE; col += 1) {
      if (place(state, row, col)) moves.push({ type: "play", row, col });
    }
  }
  moves.push({ type: "pass" });
  return moves;
}

export function applyMove(state: GoState, move: GoMove): GoState {
  if (state.phase !== "playing") throw new Error("Illegal move");
  if (move.type === "pass") {
    const next: GoState = {
      ...state,
      currentPlayer: opponent(state.currentPlayer),
      passes: state.passes + 1,
      moveNumber: state.moveNumber + 1,
    };
    return next.passes >= 2 ? finish(next) : next;
  }
  const placed = place(state, move.row, move.col);
  if (!placed) throw new Error("Illegal move");
  return placed;
}

export function isGameOver(state: GoState): boolean {
  return state.phase === "over";
}

export function getWinner(state: GoState): GoColor | null {
  return state.winner;
}

export function createInitialState(): GoState {
  const board = Array.from({ length: GO_SIZE }, () => Array.from({ length: GO_SIZE }, () => null));
  return {
    board,
    currentPlayer: "black",
    passes: 0,
    seen: [boardKey(board)],
    phase: "playing",
    score: null,
    winner: null,
    moveNumber: 1,
  };
}

export function isEye(board: GoBoard, row: number, col: number, color: GoColor): boolean {
  if (board[row]?.[col]) return false;
  const around = neighbors(row, col);
  return around.length > 0 && around.every((next) => board[next.row]?.[next.col] === color);
}
