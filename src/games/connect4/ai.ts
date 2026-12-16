import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { COLS, ROWS } from "./board";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import type { Connect4Move, Connect4Player, Connect4State } from "./types";

/** 終局分數。絕對值永遠大於視窗評估，勝敗不會被中欄加分蓋過。 */
export const CONNECT4_WIN_SCORE = 100_000;
export const CONNECT4_L1_EPSILON = 0.5;
export const CONNECT4_L2_EPSILON = 0.5;

/** 含根著在內的 5 層。欄數只有 7，中欄優先之後這個深度仍是一手之內。 */
export const CONNECT4_L2_DEPTH = 5;

const CENTER = [0, 1, 2, 3, 2, 1, 0] as const;

function windowValue(own: number, opp: number): number {
  if (own > 0 && opp > 0) return 0;
  if (own === 3) return 50;
  if (own === 2) return 10;
  if (own === 1) return 1;
  if (opp === 3) return -40;
  if (opp === 2) return -8;
  if (opp === 1) return -1;
  return 0;
}

function staticScore(state: Connect4State, root: Connect4Player): number {
  const board = state.board;
  let score = 0;
  const windows: { row: number; col: number; dr: number; dc: number }[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (col + 3 < COLS) windows.push({ row, col, dr: 0, dc: 1 });
      if (row + 3 < ROWS) windows.push({ row, col, dr: 1, dc: 0 });
      if (row + 3 < ROWS && col + 3 < COLS) windows.push({ row, col, dr: 1, dc: 1 });
      if (row + 3 < ROWS && col - 3 >= 0) windows.push({ row, col, dr: 1, dc: -1 });
    }
  }
  for (const window of windows) {
    let own = 0;
    let opp = 0;
    for (let i = 0; i < 4; i += 1) {
      const cell = board[window.row + window.dr * i][window.col + window.dc * i];
      if (cell === root) own += 1;
      else if (cell !== null) opp += 1;
    }
    score += windowValue(own, opp);
  }
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const cell = board[row][col];
      if (cell === null) continue;
      const weight = CENTER[col] ?? 0;
      score += cell === root ? weight : -weight;
    }
  }
  return score;
}

function sideCanWinNow(state: Connect4State): boolean {
  if (isGameOver(state)) return false;
  const player = state.currentPlayer;
  for (const move of getLegalMoves(state)) {
    if (getWinner(applyMove(state, move)) === player) return true;
  }
  return false;
}

export function evaluateConnect4(state: Connect4State, root: Connect4Player): number {
  if (isGameOver(state)) {
    const winner = getWinner(state);
    if (winner === null) return 0;
    const margin = 50 - state.moveNumber;
    return winner === root ? CONNECT4_WIN_SCORE + margin : -CONNECT4_WIN_SCORE - margin;
  }
  if (sideCanWinNow(state)) {
    const threat = CONNECT4_WIN_SCORE - 50;
    return state.currentPlayer === root ? threat : -threat;
  }
  return staticScore(state, root);
}

/** Level 1：只看落下之後的視窗與中欄，不搜對手的應著；對方下一步能連四會被當成幾乎必敗。 */
export class Connect4AiLevel1 implements AiPlayer<Connect4State, Connect4Move> {
  readonly id = "connect4-ai-l1";
  readonly name = "Connect Four AI (Level 1 - Heuristic)";
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: Connect4State, legalMoves: Connect4Move[]): Promise<Connect4Move> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const scored = legalMoves.map((move) => ({
      item: move,
      score: evaluateConnect4(applyMove(state, move), state.currentPlayer),
    }));
    return pickWithinEpsilon(scored, CONNECT4_L1_EPSILON, this.rng, CONNECT4_WIN_SCORE);
  }
}

/** Level 2：Minimax + Alpha-Beta，葉節點用同一套視窗評估。 */
export class Connect4AiLevel2 implements AiPlayer<Connect4State, Connect4Move> {
  readonly id = "connect4-ai-l2";
  readonly name = "Connect Four AI (Level 2 - Minimax)";
  /** 最近一次 selectMove 進入搜尋的節點數。 */
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: Connect4State, legalMoves: Connect4Move[]): Promise<Connect4Move> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = 0;
    if (legalMoves.length === 1) return legalMoves[0];

    const root = state.currentPlayer;
    const scored: { item: Connect4Move; score: number }[] = [];
    let bestScore = -Infinity;
    for (const move of legalMoves) {
      const next = applyMove(state, move);
      const alpha = bestScore === -Infinity ? -Infinity : bestScore - CONNECT4_L2_EPSILON;
      const score = this.minimax(next, CONNECT4_L2_DEPTH - 1, alpha, Infinity, next.currentPlayer === root, root);
      scored.push({ item: move, score });
      if (score > bestScore) bestScore = score;
    }
    return pickWithinEpsilon(scored, CONNECT4_L2_EPSILON, this.rng, CONNECT4_WIN_SCORE);
  }

  private minimax(
    state: Connect4State,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    root: Connect4Player,
  ): number {
    this.nodes += 1;
    if (depth === 0 || isGameOver(state)) return evaluateConnect4(state, root);
    const moves = getLegalMoves(state);
    if (moves.length === 0) return evaluateConnect4(state, root);

    if (maximizing) {
      let value = -Infinity;
      for (const move of moves) {
        const next = applyMove(state, move);
        const score = this.minimax(
          next,
          depth - 1,
          alpha,
          beta,
          next.currentPlayer === root,
          root,
        );
        value = Math.max(value, score);
        alpha = Math.max(alpha, score);
        if (beta <= alpha) break;
      }
      return value;
    }

    let value = Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const score = this.minimax(
        next,
        depth - 1,
        alpha,
        beta,
        next.currentPlayer === root,
        root,
      );
      value = Math.min(value, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return value;
  }
}

export function createConnect4AiLevel1(options?: AiOptions): Connect4AiLevel1 {
  return new Connect4AiLevel1(options);
}

export function createConnect4AiLevel2(options?: AiOptions): Connect4AiLevel2 {
  return new Connect4AiLevel2(options);
}
