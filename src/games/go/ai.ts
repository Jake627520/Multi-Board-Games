import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { applyMove, getLegalMoves, isEye, opponent } from "./rules";
import type { GoColor, GoMove, GoState } from "./types";
import { GO_SIZE } from "./types";

/**
 * 初學者程度。Level 1 只看一手：提子、氣、避免填眼與自緊氣。
 * Level 2 對評分最高的少數候選再看對手的一手，節點有上限。
 * 不讀征子，也不會判斷死活；終局要自己把死子提掉。
 */
export const GO_NODE_CAP = 1_800;
export const GO_L2_CANDIDATES = 8;

function libertyCount(state: GoState, row: number, col: number): number {
  const color = state.board[row]?.[col];
  if (!color) return 0;
  const seen = new Set<string>();
  const libs = new Set<string>();
  const stack = [{ row, col }];
  seen.add(`${row},${col}`);
  while (stack.length > 0) {
    const current = stack.pop() as { row: number; col: number };
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const r = current.row + dr;
      const c = current.col + dc;
      if (r < 0 || c < 0 || r >= GO_SIZE || c >= GO_SIZE) continue;
      const id = `${r},${c}`;
      const cell = state.board[r]?.[c] ?? null;
      if (cell === null) libs.add(id);
      else if (cell === color && !seen.has(id)) {
        seen.add(id);
        stack.push({ row: r, col: c });
      }
    }
  }
  return libs.size;
}

function heuristic(state: GoState, move: GoMove, root: GoColor): number {
  if (move.type === "pass") return state.passes === 1 ? 5 : -8;
  if (isEye(state.board, move.row, move.col, root)) return -60;
  const before = countColor(state, opponent(root));
  const next = applyMove(state, move);
  const captured = before - countColor(next, opponent(root));
  let score = captured * 80;
  score += libertyCount(next, move.row, move.col) * 3;
  if (libertyCount(next, move.row, move.col) <= 1) score -= 25;
  score += 4 - Math.abs(move.row - 4) - Math.abs(move.col - 4);
  return score;
}

function countColor(state: GoState, color: GoColor): number {
  let count = 0;
  for (const row of state.board) {
    for (const cell of row) if (cell === color) count += 1;
  }
  return count;
}

export class GoAiLevel1 implements AiPlayer<GoState, GoMove> {
  readonly id = "go-ai-l1";
  readonly name = "Go AI (Level 1 - Heuristic)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: GoState, legalMoves: GoMove[]): Promise<GoMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    this.nodes = legalMoves.length;
    const scored = legalMoves.map((move) => ({ item: move, score: heuristic(state, move, state.currentPlayer) }));
    return pickWithinEpsilon(scored, 2, this.rng, 500);
  }
}

export class GoAiLevel2 implements AiPlayer<GoState, GoMove> {
  readonly id = "go-ai-l2";
  readonly name = "Go AI (Level 2 - Shallow)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(state: GoState, legalMoves: GoMove[]): Promise<GoMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const root = state.currentPlayer;
    const ranked = legalMoves
      .map((move) => ({ item: move, score: heuristic(state, move, root) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, GO_L2_CANDIDATES);
    let nodes = legalMoves.length;
    const scored = ranked.map((candidate) => {
      if (nodes > GO_NODE_CAP) return candidate;
      const next = applyMove(state, candidate.item);
      if (next.phase === "over") return { item: candidate.item, score: next.winner === root ? 400 : -400 };
      const replies = getLegalMoves(next).slice(0, 12);
      let worst = 200;
      for (const reply of replies) {
        nodes += 1;
        if (nodes > GO_NODE_CAP) break;
        const after = applyMove(next, reply);
        const swing = heuristic(after, { type: "pass" }, root);
        worst = Math.min(worst, candidate.score - Math.max(0, heuristic(next, reply, next.currentPlayer)) / 4 + swing / 20);
      }
      return { item: candidate.item, score: worst };
    });
    this.nodes = nodes;
    return pickWithinEpsilon(scored, 2, this.rng, 400);
  }
}

export function createGoAiLevel1(options?: AiOptions): GoAiLevel1 {
  return new GoAiLevel1(options);
}

export function createGoAiLevel2(options?: AiOptions): GoAiLevel2 {
  return new GoAiLevel2(options);
}
