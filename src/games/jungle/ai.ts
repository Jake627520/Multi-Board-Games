import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { RANK } from "./board";
import { applyMove, getLegalMoves, getWinner, isEnemyDen, isGameOver, isWeakened } from "./rules";
import type { JungleMove, JunglePlayer, JungleState } from "./types";

export const JUNGLE_WIN_SCORE = 100_000;
export const JUNGLE_L1_EPSILON = 0.5;
export const JUNGLE_L2_EPSILON = 0.5;

/** 含根著在內的 3 層。八隻獸的分支比四子棋小，這個深度仍是一手之內。 */
export const JUNGLE_L2_DEPTH = 3;

function advance(player: JunglePlayer, row: number): number {
  return player === "black" ? row : 8 - row;
}

function canEnterDenNow(state: JungleState): boolean {
  return getLegalMoves(state).some((move) => isEnemyDen(state.currentPlayer, move.to.row, move.to.col));
}

export function evaluateJungle(state: JungleState, root: JunglePlayer): number {
  const winner = getWinner(state);
  if (winner !== null) return winner === root ? JUNGLE_WIN_SCORE : -JUNGLE_WIN_SCORE;
  if (canEnterDenNow(state)) {
    const threat = JUNGLE_WIN_SCORE - 50;
    return state.currentPlayer === root ? threat : -threat;
  }

  let score = 0;
  for (let row = 0; row < state.board.length; row += 1) {
    for (let col = 0; col < state.board[row].length; col += 1) {
      const piece = state.board[row][col];
      if (piece === null) continue;
      const material = RANK[piece.animal] * 20 + advance(piece.player, row) * 2;
      const trapped = isWeakened(piece, row, col) ? RANK[piece.animal] * 15 : 0;
      if (piece.player === root) score += material - trapped;
      else score -= material - trapped;
    }
  }
  return score;
}

function orderScore(state: JungleState, move: JungleMove): number {
  const target = state.board[move.to.row][move.to.col];
  let score = advance(state.currentPlayer, move.to.row) - advance(state.currentPlayer, move.from.row);
  if (isEnemyDen(state.currentPlayer, move.to.row, move.to.col)) score += 1_000;
  if (target) score += 100 + RANK[target.animal] * 5;
  return score;
}

function ordered(state: JungleState, moves: readonly JungleMove[]): JungleMove[] {
  if (moves.length <= 1) return [...moves];
  return [...moves].sort((a, b) => orderScore(state, b) - orderScore(state, a));
}

/** Level 1：吃子、靠近獸穴、別把己子留在對方陷阱。不搜對方的應著；對方下一步能入穴會被當成幾乎必敗。 */
export class JungleAiLevel1 implements AiPlayer<JungleState, JungleMove> {
  readonly id = "jungle-ai-l1";
  readonly name = "Jungle AI (Level 1 - Heuristic)";
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: JungleState, legalMoves: JungleMove[]): Promise<JungleMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const scored = legalMoves.map((move) => ({
      item: move,
      score: evaluateJungle(applyMove(state, move), state.currentPlayer),
    }));
    return pickWithinEpsilon(scored, JUNGLE_L1_EPSILON, this.rng, JUNGLE_WIN_SCORE);
  }
}

/** Level 2：Minimax + Alpha-Beta。吃子與入穴排在前面。 */
export class JungleAiLevel2 implements AiPlayer<JungleState, JungleMove> {
  readonly id = "jungle-ai-l2";
  readonly name = "Jungle AI (Level 2 - Minimax)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: JungleState, legalMoves: JungleMove[]): Promise<JungleMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = 0;
    if (legalMoves.length === 1) return legalMoves[0];

    const root = state.currentPlayer;
    const scored: { item: JungleMove; score: number }[] = [];
    let bestScore = -Infinity;
    for (const move of ordered(state, legalMoves)) {
      const next = applyMove(state, move);
      const alpha = bestScore === -Infinity ? -Infinity : bestScore - JUNGLE_L2_EPSILON;
      const score = this.minimax(next, JUNGLE_L2_DEPTH - 1, alpha, Infinity, next.currentPlayer === root, root);
      scored.push({ item: move, score });
      if (score > bestScore) bestScore = score;
    }
    return pickWithinEpsilon(scored, JUNGLE_L2_EPSILON, this.rng, JUNGLE_WIN_SCORE);
  }

  private minimax(
    state: JungleState,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    root: JunglePlayer,
  ): number {
    this.nodes += 1;
    if (depth === 0 || isGameOver(state)) return evaluateJungle(state, root);
    const moves = ordered(state, getLegalMoves(state));
    if (moves.length === 0) return evaluateJungle(state, root);

    if (maximizing) {
      let value = -Infinity;
      for (const move of moves) {
        const next = applyMove(state, move);
        const score = this.minimax(next, depth - 1, alpha, beta, next.currentPlayer === root, root);
        value = Math.max(value, score);
        alpha = Math.max(alpha, score);
        if (beta <= alpha) break;
      }
      return value;
    }

    let value = Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const score = this.minimax(next, depth - 1, alpha, beta, next.currentPlayer === root, root);
      value = Math.min(value, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return value;
  }
}

export function createJungleAiLevel1(options?: AiOptions): JungleAiLevel1 {
  return new JungleAiLevel1(options);
}

export function createJungleAiLevel2(options?: AiOptions): JungleAiLevel2 {
  return new JungleAiLevel2(options);
}
