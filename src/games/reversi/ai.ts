import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { applyMove, countDiscs, getLegalMoves, isGameOver, opponent, placementMoves } from "./rules";
import type { ReversiMove, ReversiPlayer, ReversiState } from "./types";

/**
 * 角最高、角旁（星位與邊角鄰格）最低、其餘邊線中等。
 * 這張表同時給 Level 1 的一手評估和 Level 2 的葉節點。
 */
const WEIGHTS: readonly (readonly number[])[] = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [10, -2, 1, 1, 1, 1, -2, 10],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [10, -2, 1, 1, 1, 1, -2, 10],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
];

/** 行動力只做小數加減，不能壓過一角（100）。 */
const MOBILITY = 5;

/**
 * 終局子數差。絕對值永遠大於任何盤面評估，所以搜尋看到的勝敗不會被角的分數蓋過。
 * 差距本身留在分數裡，同樣能贏時偏好吃得更多。
 */
export const REVERSI_WIN_SCORE = 100_000;

/** 分數是整數。0.5 只把完全同分視為並列。 */
export const REVERSI_L1_EPSILON = 0.5;
export const REVERSI_L2_EPSILON = 0.5;

/** 含根著在內的 4 層。8×8 的分支比五子棋小，這個深度在瀏覽器裡仍是一手之內。 */
export const REVERSI_L2_DEPTH = 4;

export function evaluateReversi(state: ReversiState, root: ReversiPlayer): number {
  if (isGameOver(state)) {
    const { black, white } = countDiscs(state.board);
    const mine = root === "black" ? black : white;
    const theirs = root === "black" ? white : black;
    if (mine === theirs) return 0;
    const margin = mine - theirs;
    return margin > 0 ? REVERSI_WIN_SCORE + margin : -REVERSI_WIN_SCORE + margin;
  }

  let score = 0;
  for (let row = 0; row < WEIGHTS.length; row += 1) {
    for (let col = 0; col < WEIGHTS[row].length; col += 1) {
      const cell = state.board[row][col];
      if (cell === null) continue;
      const weight = WEIGHTS[row][col];
      score += cell === root ? weight : -weight;
    }
  }
  const mine = placementMoves(state.board, root).length;
  const theirs = placementMoves(state.board, opponent(root)).length;
  return score + (mine - theirs) * MOBILITY;
}

function orderScore(state: ReversiState, move: ReversiMove): number {
  if (move.type === "pass") return -1_000;
  const player = state.currentPlayer;
  let score = WEIGHTS[move.row][move.col];
  const board = state.board;
  const other = opponent(player);
  const dirs = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
  ] as const;
  for (const [dr, dc] of dirs) {
    let r = move.row + dr;
    let c = move.col + dc;
    let seen = 0;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === other) {
      seen += 1;
      r += dr;
      c += dc;
    }
    if (seen > 0 && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === player) {
      r = move.row + dr;
      c = move.col + dc;
      for (let i = 0; i < seen; i += 1) {
        score += 2 * WEIGHTS[r][c];
        r += dr;
        c += dc;
      }
    }
  }
  return score;
}

function ordered(state: ReversiState, moves: readonly ReversiMove[]): ReversiMove[] {
  if (moves.length <= 1) return [...moves];
  return [...moves].sort((a, b) => orderScore(state, b) - orderScore(state, a));
}

/** Level 1：只看落子之後的角邊分數，不搜對手的應著。 */
export class ReversiAiLevel1 implements AiPlayer<ReversiState, ReversiMove> {
  readonly id = "reversi-ai-l1";
  readonly name = "Reversi AI (Level 1 - Heuristic)";
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: ReversiState, legalMoves: ReversiMove[]): Promise<ReversiMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const scored = legalMoves.map((move) => ({
      item: move,
      score: evaluateReversi(applyMove(state, move), state.currentPlayer),
    }));
    return pickWithinEpsilon(scored, REVERSI_L1_EPSILON, this.rng, REVERSI_WIN_SCORE);
  }
}

/** Level 2：Minimax + Alpha-Beta，葉節點用同一套角邊評估。 */
export class ReversiAiLevel2 implements AiPlayer<ReversiState, ReversiMove> {
  readonly id = "reversi-ai-l2";
  readonly name = "Reversi AI (Level 2 - Minimax)";
  /** 最近一次 selectMove 進入搜尋的節點數。剪枝會讓它小於完整極小化極大。 */
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: ReversiState, legalMoves: ReversiMove[]): Promise<ReversiMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = 0;
    if (legalMoves.length === 1) return legalMoves[0];

    const root = state.currentPlayer;
    const scored: { item: ReversiMove; score: number }[] = [];
    let bestScore = -Infinity;
    for (const move of ordered(state, legalMoves)) {
      const next = applyMove(state, move);
      const alpha = bestScore === -Infinity ? -Infinity : bestScore - REVERSI_L2_EPSILON;
      const score = this.minimax(
        next,
        REVERSI_L2_DEPTH - 1,
        alpha,
        Infinity,
        next.currentPlayer === root,
        root,
      );
      scored.push({ item: move, score });
      if (score > bestScore) bestScore = score;
    }
    return pickWithinEpsilon(scored, REVERSI_L2_EPSILON, this.rng, REVERSI_WIN_SCORE);
  }

  private minimax(
    state: ReversiState,
    depth: number,
    alpha: number,
    beta: number,
    maximizing: boolean,
    root: ReversiPlayer,
  ): number {
    this.nodes += 1;
    if (depth === 0 || isGameOver(state)) return evaluateReversi(state, root);

    const moves = ordered(state, getLegalMoves(state));
    if (moves.length === 0) return evaluateReversi(state, root);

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

export function createReversiAiLevel1(options?: AiOptions): ReversiAiLevel1 {
  return new ReversiAiLevel1(options);
}

export function createReversiAiLevel2(options?: AiOptions): ReversiAiLevel2 {
  return new ReversiAiLevel2(options);
}
