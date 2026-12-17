import type { AiPlayer } from "../../core/ai/types";
import { pickWithinEpsilon, resolveRng, type AiOptions, type Rng } from "../../core/ai/random";
import { RANK_STRENGTH } from "./types";
import type { JunqiMove, JunqiRank, JunqiViewPiece, JunqiViewState } from "./types";

/**
 * 只讀投影。暗子的 rank 是 null，評分不得假設它的真實階級。
 * Level 1：佈陣用自動佈陣；對局看已知子力、未知子則保守。
 * Level 2：同一套分數，並避開緊鄰的已知較強敵子。沒有對暗子做搜索。
 */
const MOVE_CAP = 2_000;

function known(piece: JunqiViewPiece | null | undefined): JunqiRank | null {
  return piece?.rank ?? null;
}

function score(view: JunqiViewState, move: JunqiMove): number {
  if (move.type === "auto-place" || move.type === "ready") return 1_000_000 - (move.type === "auto-place" ? move.seed : 0);
  if (move.type === "unplace") return -100;
  if (move.type !== "move") return 0;
  const src = view.board[move.from.row]?.[move.from.col];
  const dest = view.board[move.to.row]?.[move.to.col];
  if (!src) return -50;
  const owner = src.owner;
  const forward = owner === "red" ? 1 : -1;
  let value = (move.to.row - move.from.row) * forward * 2;
  const attack = known(src);
  const defense = known(dest ?? null);
  if (dest && attack && defense) {
    if (defense === "flag") value += 500;
    else if (attack === "bomb") value += 30 + (RANK_STRENGTH[defense] ?? 0);
    else if (defense === "mine" && attack === "engineer") value += 40;
    else if (defense === "mine") value -= 35;
    else if (RANK_STRENGTH[attack] > RANK_STRENGTH[defense]) value += 20 + RANK_STRENGTH[defense];
    else if (RANK_STRENGTH[attack] === RANK_STRENGTH[defense]) value += 4;
    else value -= 30;
  } else if (dest && attack && defense === null) {
    if (attack === "commander" || attack === "general") value -= 20;
    else if (attack === "engineer" || attack === "bomb") value += 6;
    else value -= 2;
  }
  if (move.type === "move" && attack) {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const near = view.board[move.to.row + dr]?.[move.to.col + dc];
      const rank = known(near ?? null);
      if (near && near.owner !== owner && rank && RANK_STRENGTH[rank] > RANK_STRENGTH[attack] && rank !== "bomb") {
        value -= 8;
      }
    }
  }
  return value;
}

export class JunqiAiLevel1 implements AiPlayer<JunqiViewState, JunqiMove> {
  readonly id = "junqi-ai-l1";
  readonly name = "Junqi AI (Level 1 - Visible)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(view: JunqiViewState, legalMoves: JunqiMove[]): Promise<JunqiMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const considered = legalMoves.slice(0, MOVE_CAP);
    this.nodes = considered.length;
    const scored = considered.map((move) => ({ item: move, score: score(view, move) }));
    return pickWithinEpsilon(scored, 1, this.rng, 1_000_000);
  }
}

export class JunqiAiLevel2 implements AiPlayer<JunqiViewState, JunqiMove> {
  readonly id = "junqi-ai-l2";
  readonly name = "Junqi AI (Level 2 - Cautious)";
  nodes = 0;
  private readonly rng: Rng;

  constructor(options?: AiOptions) {
    this.rng = resolveRng(options);
  }

  async selectMove(view: JunqiViewState, legalMoves: JunqiMove[]): Promise<JunqiMove> {
    if (!legalMoves || legalMoves.length === 0) throw new Error("No legal moves available");
    const considered = legalMoves.slice(0, MOVE_CAP);
    this.nodes = considered.length;
    const scored = considered.map((move) => ({ item: move, score: score(view, move) }));
    return pickWithinEpsilon(scored, 0.5, this.rng, 1_000_000);
  }
}

export function createJunqiAiLevel1(options?: AiOptions): JunqiAiLevel1 {
  return new JunqiAiLevel1(options);
}

export function createJunqiAiLevel2(options?: AiOptions): JunqiAiLevel2 {
  return new JunqiAiLevel2(options);
}
