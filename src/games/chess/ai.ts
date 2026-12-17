import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { applyUnchecked, chessResult, getLegalMoves, opponent } from "./rules";
import type { ChessColor, ChessMove, ChessState, PieceKind } from "./types";

export const CHESS_WIN_SCORE = 100_000;
export const CHESS_L1_EPSILON = 15;
export const CHESS_NODE_CAP = 2_500;
export const CHESS_L2_DEPTH = 2;

const VALUE: Record<PieceKind, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function material(state: ChessState, root: ChessColor): number {
  let score = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row]?.[col];
      if (!piece || piece.kind === "k") continue;
      let extra = 0;
      if (piece.kind === "n" || piece.kind === "p") {
        extra = 3 - Math.abs(row - 3.5) - Math.abs(col - 3.5);
      }
      const signed = VALUE[piece.kind] + extra;
      score += piece.color === root ? signed : -signed;
    }
  }
  return score;
}

function evaluate(state: ChessState, root: ChessColor): number {
  const result = chessResult(state);
  if (result.over) {
    if (result.winner === null) return 0;
    const tempo = 40 - state.fullmove;
    return result.winner === root ? CHESS_WIN_SCORE + tempo : -CHESS_WIN_SCORE - tempo;
  }
  return material(state, root);
}

interface Budget {
  nodes: number;
  readonly cap: number;
}

function search(state: ChessState, depth: number, alpha: number, beta: number, root: ChessColor, budget: Budget): number {
  budget.nodes += 1;
  if (budget.nodes > budget.cap || depth === 0) return evaluate(state, root);
  const result = chessResult(state);
  if (result.over) return evaluate(state, root);
  const moves = getLegalMoves(state);
  const ordered = [...moves].sort((a, b) => captureRank(state, b) - captureRank(state, a));
  const maximizing = state.currentPlayer === root;
  let value = maximizing ? -Infinity : Infinity;
  for (const move of ordered) {
    if (budget.nodes > budget.cap) break;
    const next = applyUnchecked(state, move);
    const score = search(next, depth - 1, alpha, beta, root, budget);
    if (maximizing) {
      value = Math.max(value, score);
      alpha = Math.max(alpha, score);
    } else {
      value = Math.min(value, score);
      beta = Math.min(beta, score);
    }
    if (beta <= alpha) break;
  }
  return value === Infinity || value === -Infinity ? evaluate(state, root) : value;
}

function captureRank(state: ChessState, move: ChessMove): number {
  const target = state.board[move.to.row]?.[move.to.col];
  return target ? VALUE[target.kind] : 0;
}

function choose(state: ChessState, legalMoves: ChessMove[], depth: number, rng: Rng, epsilon: number, budget: Budget): ChessMove {
  if (legalMoves.length === 1) return legalMoves[0] as ChessMove;
  const scored = legalMoves.map((move) => {
    if (budget.nodes > budget.cap) return { item: move, score: 0 };
    const next = applyUnchecked(state, move);
    const score = depth <= 1 ? evaluate(next, state.currentPlayer) : search(next, depth - 1, -Infinity, Infinity, state.currentPlayer, budget);
    return { item: move, score };
  });
  return pickWithinEpsilon(scored, epsilon, rng, CHESS_WIN_SCORE);
}

export class ChessAiLevel1 implements AiPlayer<ChessState, ChessMove> {
  readonly id = "chess-ai-l1";
  readonly name = "Chess AI (Level 1 - Material)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: ChessState, legalMoves: ChessMove[]): Promise<ChessMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = legalMoves.length;
    return choose(state, legalMoves, 1, this.rng, CHESS_L1_EPSILON, { nodes: 0, cap: CHESS_NODE_CAP });
  }
}

export class ChessAiLevel2 implements AiPlayer<ChessState, ChessMove> {
  readonly id = "chess-ai-l2";
  readonly name = "Chess AI (Level 2 - Minimax)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: ChessState, legalMoves: ChessMove[]): Promise<ChessMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const budget: Budget = { nodes: 0, cap: CHESS_NODE_CAP };
    const chosen = choose(state, legalMoves, CHESS_L2_DEPTH, this.rng, 8, budget);
    this.nodes = budget.nodes;
    return chosen;
  }
}

export function createChessAiLevel1(options?: AiOptions): ChessAiLevel1 {
  return new ChessAiLevel1(options);
}

export function createChessAiLevel2(options?: AiOptions): ChessAiLevel2 {
  return new ChessAiLevel2(options);
}

export { opponent };
