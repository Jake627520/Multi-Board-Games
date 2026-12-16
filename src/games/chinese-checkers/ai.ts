import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { BLACK_TIP, HOLE_COUNT, RED_GOAL, RED_TIP, hexDistance } from "./board";
import { applyMove, getLegalMoves, getWinner, goalOf, isGameOver } from "./rules";
import type { CheckersMove, CheckersPlayer, CheckersState } from "./types";

export const CHECKERS_WIN_SCORE = 100_000;
export const CHECKERS_L1_EPSILON = 0.5;
export const CHECKERS_L2_EPSILON = 0.5;

/** 含根著在內的 2 層：自己的一步，加上對方的最佳應著。 */
export const CHECKERS_L2_DEPTH = 2;

const GOAL_BONUS = 30;

function tipOf(player: CheckersPlayer): number {
  return player === "red" ? RED_TIP : BLACK_TIP;
}

export function evaluateCheckers(state: CheckersState, root: CheckersPlayer): number {
  if (isGameOver(state)) {
    const winner = state.winner ?? getWinner(state);
    if (winner === null) return 0;
    return winner === root ? CHECKERS_WIN_SCORE : -CHECKERS_WIN_SCORE;
  }
  let score = 0;
  const rootGoal = new Set(goalOf(root));
  const otherGoal = new Set(goalOf(root === "red" ? "black" : "red"));
  for (let id = 0; id < HOLE_COUNT; id += 1) {
    const piece = state.holes[id];
    if (piece === null) continue;
    const toward = piece === root ? tipOf(root) : tipOf(piece);
    const distance = hexDistance(id, toward);
    score += piece === root ? -distance : distance;
    if (piece === root && rootGoal.has(id)) score += GOAL_BONUS;
    if (piece !== root && otherGoal.has(id)) score -= GOAL_BONUS;
  }
  return score;
}

function orderScore(state: CheckersState, move: CheckersMove): number {
  const player = state.currentPlayer;
  const before = hexDistance(move.from, tipOf(player));
  const after = hexDistance(move.to, tipOf(player));
  return before - after + move.path.length;
}

function ordered(state: CheckersState, moves: readonly CheckersMove[]): CheckersMove[] {
  if (moves.length <= 1) return [...moves];
  return [...moves].sort((a, b) => orderScore(state, b) - orderScore(state, a));
}

/** Level 1：只看這一手把棋子拉近對面尖多少，不搜對方。 */
export class ChineseCheckersAiLevel1 implements AiPlayer<CheckersState, CheckersMove> {
  readonly id = "chinese-checkers-ai-l1";
  readonly name = "Chinese Checkers AI (Level 1 - Heuristic)";
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: CheckersState, legalMoves: CheckersMove[]): Promise<CheckersMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const scored = legalMoves.map((move) => ({
      item: move,
      score: evaluateCheckers(applyMove(state, move), state.currentPlayer),
    }));
    return pickWithinEpsilon(scored, CHECKERS_L1_EPSILON, this.rng, CHECKERS_WIN_SCORE);
  }
}

/** Level 2：Minimax + Alpha-Beta，葉節點用同一套距離。 */
export class ChineseCheckersAiLevel2 implements AiPlayer<CheckersState, CheckersMove> {
  readonly id = "chinese-checkers-ai-l2";
  readonly name = "Chinese Checkers AI (Level 2 - Minimax)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: CheckersState, legalMoves: CheckersMove[]): Promise<CheckersMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = 0;
    if (legalMoves.length === 1) return legalMoves[0];

    const root = state.currentPlayer;
    const scored: { item: CheckersMove; score: number }[] = [];
    let bestScore = -Infinity;
    for (const move of ordered(state, legalMoves)) {
      const next = applyMove(state, move);
      const alpha = bestScore === -Infinity ? -Infinity : bestScore - CHECKERS_L2_EPSILON;
      const score = this.minimax(next, CHECKERS_L2_DEPTH - 1, alpha, Infinity, next.currentPlayer === root, root);
      scored.push({ item: move, score });
      if (score > bestScore) bestScore = score;
    }
    return pickWithinEpsilon(scored, CHECKERS_L2_EPSILON, this.rng, CHECKERS_WIN_SCORE);
  }

  private minimax(
    state: CheckersState,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    root: CheckersPlayer,
  ): number {
    this.nodes += 1;
    if (depth === 0 || isGameOver(state)) return evaluateCheckers(state, root);
    const moves = ordered(state, getLegalMoves(state));
    if (moves.length === 0) return evaluateCheckers(state, root);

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

export function createChineseCheckersAiLevel1(options?: AiOptions): ChineseCheckersAiLevel1 {
  return new ChineseCheckersAiLevel1(options);
}

export function createChineseCheckersAiLevel2(options?: AiOptions): ChineseCheckersAiLevel2 {
  return new ChineseCheckersAiLevel2(options);
}
