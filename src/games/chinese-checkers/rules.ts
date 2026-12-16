import {
  BLACK_GOAL,
  HOLE_COUNT,
  NEIGHBORS,
  RED_GOAL,
  cloneHoles,
  jumpLanding,
} from "./board";
import type { CheckersMove, CheckersPlayer, CheckersState } from "./types";

export function opponent(player: CheckersPlayer): CheckersPlayer {
  return player === "red" ? "black" : "red";
}

export function goalOf(player: CheckersPlayer): readonly number[] {
  return player === "red" ? RED_GOAL : BLACK_GOAL;
}

export function cornerFilled(holes: readonly (CheckersPlayer | null)[], player: CheckersPlayer): boolean {
  return goalOf(player).every((id) => holes[id] === player);
}

function winnerByCorners(holes: readonly (CheckersPlayer | null)[]): CheckersPlayer | null {
  if (cornerFilled(holes, "red")) return "red";
  if (cornerFilled(holes, "black")) return "black";
  return null;
}

function rawMoves(state: CheckersState): CheckersMove[] {
  const moves: CheckersMove[] = [];
  const holes = state.holes;
  for (let from = 0; from < HOLE_COUNT; from += 1) {
    if (holes[from] !== state.currentPlayer) continue;
    const seen = new Set<number>();

    for (const next of NEIGHBORS[from]) {
      if (holes[next] !== null || seen.has(next)) continue;
      seen.add(next);
      moves.push({ from, to: next, path: [next] });
    }

    const visited = new Set<number>([from]);
    const queue: { at: number; path: number[] }[] = [];
    for (const mid of NEIGHBORS[from]) {
      if (holes[mid] === null) continue;
      const landing = jumpLanding(from, mid);
      if (landing === null || holes[landing] !== null || visited.has(landing)) continue;
      visited.add(landing);
      queue.push({ at: landing, path: [landing] });
    }

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (!seen.has(current.at)) {
        seen.add(current.at);
        moves.push({ from, to: current.at, path: current.path });
      }
      for (const mid of NEIGHBORS[current.at]) {
        if (holes[mid] === null) continue;
        const landing = jumpLanding(current.at, mid);
        if (landing === null || holes[landing] !== null || visited.has(landing)) continue;
        visited.add(landing);
        queue.push({ at: landing, path: [...current.path, landing] });
      }
    }
  }
  return moves;
}

export function isGameOver(state: CheckersState): boolean {
  if (state.winner !== null) return true;
  if (winnerByCorners(state.holes) !== null) return true;
  return rawMoves(state).length === 0;
}

export function getWinner(state: CheckersState): CheckersPlayer | null {
  const filled = winnerByCorners(state.holes);
  if (filled) return filled;
  if (rawMoves(state).length === 0) return opponent(state.currentPlayer);
  return null;
}

export function getLegalMoves(state: CheckersState): CheckersMove[] {
  if (winnerByCorners(state.holes) !== null) return [];
  const moves = rawMoves(state);
  if (moves.length === 0) return [];
  return moves;
}

function sameMove(a: CheckersMove, b: CheckersMove): boolean {
  if (a.from !== b.from || a.to !== b.to || a.path.length !== b.path.length) return false;
  return a.path.every((id, index) => id === b.path[index]);
}

function withOutcome(holes: (CheckersPlayer | null)[], currentPlayer: CheckersPlayer, moveNumber: number): CheckersState {
  const filled = winnerByCorners(holes);
  if (filled) return { holes, currentPlayer, winner: filled, moveNumber };
  const draft: CheckersState = { holes, currentPlayer, winner: null, moveNumber };
  if (rawMoves(draft).length === 0) return { ...draft, winner: opponent(currentPlayer) };
  return draft;
}

export function applyMove(state: CheckersState, move: CheckersMove): CheckersState {
  if (winnerByCorners(state.holes) !== null) throw new Error("Illegal move");
  const legal = rawMoves(state);
  if (legal.length === 0) throw new Error("Illegal move");
  if (!legal.some((candidate) => sameMove(candidate, move))) throw new Error("Illegal move");

  const holes = cloneHoles(state.holes);
  const piece = holes[move.from];
  if (piece === null) throw new Error("Illegal move");
  holes[move.from] = null;
  holes[move.to] = piece;
  return withOutcome(holes, opponent(state.currentPlayer), state.moveNumber + 1);
}
