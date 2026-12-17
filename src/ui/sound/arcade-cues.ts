import type { BreakoutState } from "../../games/breakout/engine";
import type { PongState } from "../../games/pong/engine";
import type { SnakeState } from "../../games/snake/engine";
import type { TetrisState } from "../../games/tetris/engine";
import { playSound, type SoundCue } from "./sound-manager";

function sign(value: number): number {
  if (value < 0) return -1;
  if (value > 0) return 1;
  return 0;
}

function ending(cue: SoundCue): void {
  playSound(cue);
}

const TETRIS_RANK: Record<Extract<SoundCue, "click" | "move" | "rotate" | "drop" | "clear">, number> = {
  click: 1,
  move: 2,
  rotate: 3,
  drop: 4,
  clear: 5,
};

function cueWell(before: TetrisState["wells"][number], after: TetrisState["wells"][number]): SoundCue | null {
  if (after.lines > before.lines) return "clear";
  if (before.held !== after.held) return "click";
  const from = before.active;
  const to = after.active;
  if (from && !to) return "drop";
  if (!from || !to) return null;
  if (from.id !== to.id || to.row < from.row) return "drop";
  if (from.rot !== to.rot) return "rotate";
  if (from.col !== to.col) return "move";
  if (to.row > from.row + 1) return "drop";
  return null;
}

export function cueTetris(previous: TetrisState, next: TetrisState): void {
  if (next.phase === "over" && previous.phase !== "over") {
    ending(next.winner === 0 || next.winner === 1 ? "win" : "over");
    return;
  }
  if (next.phase !== "playing") return;
  let chosen: SoundCue | null = null;
  for (let index = 0; index < next.wells.length; index += 1) {
    const before = previous.wells[index];
    const after = next.wells[index];
    if (!before || !after) continue;
    const cue = cueWell(before, after);
    if (!cue || !(cue in TETRIS_RANK)) continue;
    if (!chosen || TETRIS_RANK[cue as keyof typeof TETRIS_RANK] > TETRIS_RANK[chosen as keyof typeof TETRIS_RANK]) chosen = cue;
  }
  if (chosen) playSound(chosen);
}

export function cueSnake(previous: SnakeState, next: SnakeState): void {
  if (next.phase === "over" && previous.phase !== "over") {
    ending(next.winner === 0 || next.winner === 1 ? "win" : "over");
    return;
  }
  if (next.foods > previous.foods) {
    playSound("eat");
    return;
  }
  const turned = next.snakes.some((snake, index) => snake.dir !== previous.snakes[index]?.dir);
  if (turned) playSound("move");
}

export function cueBreakout(previous: BreakoutState, next: BreakoutState): void {
  if (next.phase === "won" && previous.phase !== "won") {
    ending("win");
    return;
  }
  if (next.phase === "over" && previous.phase !== "over") {
    ending("over");
    return;
  }
  if (next.level > previous.level) {
    playSound("win");
    return;
  }
  if (next.score > previous.score) {
    playSound("break");
    return;
  }
  if (previous.phase !== "playing" || next.phase !== "playing") return;
  if (sign(previous.ball.vx) !== sign(next.ball.vx) || sign(previous.ball.vy) !== sign(next.ball.vy)) {
    playSound("bounce");
  }
}

export function cuePong(previous: PongState, next: PongState): void {
  if (next.phase === "over" && previous.phase !== "over") {
    ending("win");
    return;
  }
  if (next.score[0] !== previous.score[0] || next.score[1] !== previous.score[1]) {
    playSound("clear");
    return;
  }
  if (previous.phase !== "playing" || next.phase !== "playing") return;
  if (sign(previous.ball.vx) !== sign(next.ball.vx) || sign(previous.ball.vy) !== sign(next.ball.vy)) {
    playSound("bounce");
  }
}
