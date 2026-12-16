import type { RealtimeEngine } from "../../core/realtime/types";
import { breakoutManifest } from "./manifest";

export const BREAKOUT_W = 240;
export const BREAKOUT_H = 300;
export const BREAKOUT_STEP_MS = 16;
export const PADDLE_W = 56;
export const PADDLE_H = 8;
export const BALL_R = 4;
export const PADDLE_SPEED = 180;
const BRICK_W = 28;
const BRICK_H = 12;
const GAP = 2;
const BRICK_COLS = 8;
const LEFT = (BREAKOUT_W - (BRICK_COLS * BRICK_W + (BRICK_COLS - 1) * GAP)) / 2;
const SPEEDS = [170, 200, 230] as const;

export interface Brick {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly hp: number;
  readonly alive: boolean;
}

export interface BreakoutState {
  readonly format: "breakout-v1";
  readonly phase: "ready" | "playing" | "paused" | "over" | "won";
  readonly pausedFrom: "ready" | "playing" | null;
  readonly level: 1 | 2 | 3;
  readonly score: number;
  readonly lives: number;
  readonly speed: number;
  readonly paddle: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly ball: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly r: number };
  readonly bricks: readonly Brick[];
}

export type BreakoutInput =
  | { readonly kind: "held"; readonly dir: -1 | 0 | 1 }
  | { readonly kind: "launch" }
  | { readonly kind: "pause" };

export interface BreakoutFrame {
  readonly phase: BreakoutState["phase"];
  readonly level: number;
  readonly score: number;
  readonly lives: number;
  readonly width: number;
  readonly height: number;
  readonly paddle: BreakoutState["paddle"];
  readonly ball: BreakoutState["ball"];
  readonly bricks: readonly Brick[];
}

function bricksFor(level: 1 | 2 | 3): Brick[] {
  const rows = level === 1 ? 4 : 5;
  const bricks: Brick[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < BRICK_COLS; col += 1) {
      bricks.push({
        x: LEFT + col * (BRICK_W + GAP),
        y: 28 + row * (BRICK_H + GAP),
        w: BRICK_W,
        h: BRICK_H,
        hp: level === 3 && row === rows - 1 ? 2 : 1,
        alive: true,
      });
    }
  }
  return bricks;
}

function velocity(speed: number): { readonly vx: number; readonly vy: number } {
  const vx = speed * 0.28;
  return { vx, vy: -Math.sqrt(Math.max(0, speed * speed - vx * vx)) };
}

function paddleAt(x: number): BreakoutState["paddle"] {
  return { x, y: BREAKOUT_H - 24, w: PADDLE_W, h: PADDLE_H };
}

function stick(paddle: BreakoutState["paddle"], ball: BreakoutState["ball"]): BreakoutState["ball"] {
  return { ...ball, x: paddle.x + paddle.w / 2, y: paddle.y - BALL_R - 1 };
}

function fresh(level: 1 | 2 | 3, score: number, lives: number): BreakoutState {
  const speed = SPEEDS[level - 1] ?? SPEEDS[0];
  const flight = velocity(speed);
  const paddle = paddleAt((BREAKOUT_W - PADDLE_W) / 2);
  const ball = stick(paddle, { x: 0, y: 0, vx: flight.vx, vy: flight.vy, r: BALL_R });
  return {
    format: "breakout-v1",
    phase: "ready",
    pausedFrom: null,
    level,
    score,
    lives,
    speed,
    paddle,
    ball,
    bricks: bricksFor(level),
  };
}

function overlaps(ball: BreakoutState["ball"], rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }): boolean {
  const nearestX = Math.max(rect.x, Math.min(ball.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(ball.y, rect.y + rect.h));
  const dx = ball.x - nearestX;
  const dy = ball.y - nearestY;
  return dx * dx + dy * dy <= ball.r * ball.r;
}

function damage(ball: BreakoutState["ball"], bricks: readonly Brick[]): { readonly bricks: Brick[]; readonly score: number; readonly hit: boolean } {
  let score = 0;
  let hit = false;
  const next = bricks.map((brick) => {
    if (hit || !brick.alive || !overlaps(ball, brick)) return brick;
    hit = true;
    score += 10;
    const hp = brick.hp - 1;
    return { ...brick, hp, alive: hp > 0 };
  });
  return { bricks: next, score, hit };
}

function movePaddle(state: BreakoutState, dir: -1 | 0 | 1): BreakoutState["paddle"] {
  const dt = BREAKOUT_STEP_MS / 1000;
  const x = Math.max(0, Math.min(BREAKOUT_W - state.paddle.w, state.paddle.x + dir * PADDLE_SPEED * dt));
  return { ...state.paddle, x };
}

function advanceLevel(state: BreakoutState): BreakoutState {
  if (state.level >= 3) return { ...state, phase: "won", pausedFrom: null };
  return fresh((state.level + 1) as 2 | 3, state.score, state.lives);
}

function isBrick(value: unknown): value is Brick {
  if (typeof value !== "object" || value === null) return false;
  const brick = value as Partial<Brick>;
  return typeof brick.x === "number" && typeof brick.y === "number" && typeof brick.w === "number" && typeof brick.h === "number" && typeof brick.hp === "number" && typeof brick.alive === "boolean";
}

export function createBreakoutEngine(): RealtimeEngine<BreakoutState, BreakoutInput, BreakoutFrame> {
  const engine: RealtimeEngine<BreakoutState, BreakoutInput, BreakoutFrame> = {
    id: breakoutManifest.id,
    name: breakoutManifest.name,
    stepMs: BREAKOUT_STEP_MS,
    initialize() {
      return fresh(1, 0, 3);
    },
    input(state, input) {
      if (input.kind === "pause") return engine.pause(state, state.phase !== "paused");
      if (input.kind === "launch" && state.phase === "ready") return { ...state, phase: "playing" };
      return state;
    },
    update(state, held) {
      if (state.phase === "paused" || state.phase === "over" || state.phase === "won") return state;
      const dir = held.kind === "held" ? held.dir : 0;
      const paddle = movePaddle(state, dir);
      if (state.phase === "ready") return { ...state, paddle, ball: stick(paddle, state.ball) };
      const dt = BREAKOUT_STEP_MS / 1000;
      let ball = { ...state.ball };
      let bricks = state.bricks.slice();
      let score = state.score;
      ball = { ...ball, x: ball.x + ball.vx * dt };
      if (ball.x < ball.r) ball = { ...ball, x: ball.r, vx: Math.abs(ball.vx) };
      if (ball.x > BREAKOUT_W - ball.r) ball = { ...ball, x: BREAKOUT_W - ball.r, vx: -Math.abs(ball.vx) };
      const hitX = damage(ball, bricks);
      if (hitX.hit) {
        bricks = hitX.bricks;
        score += hitX.score;
        ball = { ...ball, vx: -ball.vx, x: ball.x + Math.sign(ball.vx || 1) };
      }
      ball = { ...ball, y: ball.y + ball.vy * dt };
      if (ball.y < ball.r) ball = { ...ball, y: ball.r, vy: Math.abs(ball.vy) };
      const hitY = damage(ball, bricks);
      if (hitY.hit) {
        bricks = hitY.bricks;
        score += hitY.score;
        ball = { ...ball, vy: -ball.vy, y: ball.y + Math.sign(ball.vy || 1) };
      }
      if (ball.vy > 0 && overlaps(ball, paddle)) {
        const center = paddle.x + paddle.w / 2;
        const offset = Math.max(-1, Math.min(1, (ball.x - center) / (paddle.w / 2)));
        const speed = Math.hypot(ball.vx, ball.vy) || state.speed;
        const angle = offset * (Math.PI / 3);
        ball = {
          ...ball,
          x: ball.x,
          y: paddle.y - ball.r - 0.1,
          vx: Math.sin(angle) * speed,
          vy: -Math.abs(Math.cos(angle) * speed),
        };
      }
      if (ball.y > BREAKOUT_H) {
        const lives = state.lives - 1;
        if (lives <= 0) return { ...state, paddle, ball, bricks, score, lives: 0, phase: "over", pausedFrom: null };
        const reset = fresh(state.level, score, lives);
        return { ...reset, bricks, score, lives };
      }
      const next: BreakoutState = { ...state, paddle, ball, bricks, score };
      if (bricks.every((brick) => !brick.alive)) return advanceLevel(next);
      return next;
    },
    render(state) {
      return {
        phase: state.phase,
        level: state.level,
        score: state.score,
        lives: state.lives,
        width: BREAKOUT_W,
        height: BREAKOUT_H,
        paddle: state.paddle,
        ball: state.ball,
        bricks: state.bricks,
      };
    },
    pause(state, paused) {
      if (state.phase === "over" || state.phase === "won") return state;
      if (paused) {
        if (state.phase === "paused") return state;
        const from = state.phase === "ready" ? "ready" : "playing";
        return { ...state, phase: "paused", pausedFrom: from };
      }
      if (state.phase !== "paused") return state;
      return { ...state, phase: state.pausedFrom ?? "playing", pausedFrom: null };
    },
    suspended(state) {
      return state.phase === "paused" || state.phase === "over" || state.phase === "won";
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid breakout save");
      const state = parsed as Partial<BreakoutState>;
      const phases = ["ready", "playing", "paused", "over", "won"];
      if (state.format !== "breakout-v1" || !phases.includes(String(state.phase))) throw new Error("Invalid breakout save");
      if (state.level !== 1 && state.level !== 2 && state.level !== 3) throw new Error("Invalid breakout save");
      if (!Array.isArray(state.bricks) || !state.bricks.every((brick) => isBrick(brick))) throw new Error("Invalid breakout save");
      if (typeof state.score !== "number" || typeof state.lives !== "number" || typeof state.speed !== "number") {
        throw new Error("Invalid breakout save");
      }
      return state as BreakoutState;
    },
  };
  return engine;
}
