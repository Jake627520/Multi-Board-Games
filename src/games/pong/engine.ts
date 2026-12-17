import type { RealtimeEngine } from "../../core/realtime/types";
import { nextRng } from "../../core/realtime/random";
import { pongManifest } from "./manifest";

export const PONG_W = 320;
export const PONG_H = 200;
export const PONG_STEP_MS = 16;
export const PONG_PADDLE_W = 8;
export const PONG_PADDLE_H = 44;
export const PONG_BALL_R = 4;
export const PONG_PADDLE_SPEED = 170;
export const PONG_AI_SPEED = 115;
export const PONG_TARGET = 7;
const BALL_SPEED = 180;

export interface PongState {
  readonly format: "pong-v1";
  readonly mode: "pvp" | "pve";
  readonly phase: "ready" | "playing" | "paused" | "over";
  readonly pausedFrom: "ready" | "playing" | null;
  readonly left: { readonly y: number };
  readonly right: { readonly y: number };
  readonly ball: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly r: number };
  readonly score: readonly [number, number];
  readonly server: 0 | 1;
  readonly winner: 0 | 1 | null;
  readonly rng: number;
}

export type PongAxis = -1 | 0 | 1;

export type PongInput =
  | { readonly kind: "held"; readonly left: PongAxis; readonly right: PongAxis }
  | { readonly kind: "launch" }
  | { readonly kind: "pause" };

export interface PongFrame {
  readonly phase: PongState["phase"];
  readonly mode: PongState["mode"];
  readonly width: number;
  readonly height: number;
  readonly left: PongState["left"];
  readonly right: PongState["right"];
  readonly ball: PongState["ball"];
  readonly score: readonly [number, number];
  readonly winner: 0 | 1 | null;
  readonly paddle: { readonly w: number; readonly h: number; readonly leftX: number; readonly rightX: number };
}

export const PONG_IDLE = { kind: "held", left: 0, right: 0 } as const satisfies PongInput;

function clampPaddle(y: number): number {
  return Math.max(0, Math.min(PONG_H - PONG_PADDLE_H, y));
}

function serve(toward: 1 | -1, y: number, rng: number, flat = false): { readonly ball: PongState["ball"]; readonly rng: number } {
  const roll = nextRng(rng >>> 0 || 1);
  const vy = flat ? 0 : (roll.value < 0.5 ? -1 : 1) * 55;
  const vx = toward * (flat ? BALL_SPEED : Math.sqrt(Math.max(1, BALL_SPEED * BALL_SPEED - vy * vy)));
  return { ball: { x: PONG_W / 2, y, vx, vy, r: PONG_BALL_R }, rng: roll.state };
}

function centerY(): number {
  return (PONG_H - PONG_PADDLE_H) / 2;
}

function readMode(options: unknown): "pvp" | "pve" {
  if (typeof options === "object" && options !== null && (options as { mode?: unknown }).mode === "pve") return "pve";
  return "pvp";
}

function overlapsPaddle(ball: PongState["ball"], x: number, y: number): boolean {
  const nearestX = Math.max(x, Math.min(ball.x, x + PONG_PADDLE_W));
  const nearestY = Math.max(y, Math.min(ball.y, y + PONG_PADDLE_H));
  const dx = ball.x - nearestX;
  const dy = ball.y - nearestY;
  return dx * dx + dy * dy <= ball.r * ball.r;
}

function bounce(ball: PongState["ball"], paddleY: number, direction: 1 | -1): PongState["ball"] {
  const center = paddleY + PONG_PADDLE_H / 2;
  const offset = Math.max(-1, Math.min(1, (ball.y - center) / (PONG_PADDLE_H / 2)));
  const speed = Math.hypot(ball.vx, ball.vy) || BALL_SPEED;
  const angle = offset * (Math.PI / 3);
  return {
    ...ball,
    vx: direction * Math.abs(Math.cos(angle) * speed),
    vy: Math.sin(angle) * speed,
    x: direction === 1 ? 10 + PONG_PADDLE_W + ball.r + 0.5 : PONG_W - 18 - ball.r - 0.5,
  };
}

function point(state: PongState, scorer: 0 | 1): PongState {
  const score: [number, number] = [state.score[0], state.score[1]];
  score[scorer] += 1;
  if (score[scorer] >= PONG_TARGET) {
    return { ...state, score, phase: "over", winner: scorer, pausedFrom: null };
  }
  const served = serve(scorer === 0 ? -1 : 1, PONG_H / 2, state.rng);
  return {
    ...state,
    score,
    ball: served.ball,
    rng: served.rng,
    phase: "ready",
    server: scorer,
    pausedFrom: null,
  };
}

export function createPongEngine(): RealtimeEngine<PongState, PongInput, PongFrame> {
  const engine: RealtimeEngine<PongState, PongInput, PongFrame> = {
    id: pongManifest.id,
    name: pongManifest.name,
    stepMs: PONG_STEP_MS,
    initialize(options) {
      const mode = readMode(options);
      const seed = typeof options === "object" && options !== null && typeof (options as { seed?: unknown }).seed === "number"
        ? ((options as { seed: number }).seed >>> 0 || 1)
        : 1;
      const served = serve(1, PONG_H / 2, seed, mode !== "pve");
      return {
        format: "pong-v1",
        mode,
        phase: "ready",
        pausedFrom: null,
        left: { y: centerY() },
        right: { y: centerY() },
        ball: served.ball,
        score: [0, 0],
        server: 0,
        winner: null,
        rng: served.rng,
      };
    },
    input(state, input) {
      if (input.kind === "pause") return engine.pause(state, state.phase !== "paused");
      if (input.kind === "launch" && state.phase === "ready") return { ...state, phase: "playing" };
      return state;
    },
    update(state, held) {
      if (state.phase === "paused" || state.phase === "over") return state;
      const axes = held.kind === "held" ? held : PONG_IDLE;
      const dt = PONG_STEP_MS / 1000;
      const left = { y: clampPaddle(state.left.y + axes.left * PONG_PADDLE_SPEED * dt) };
      const rightSpeed = state.mode === "pve" ? PONG_AI_SPEED : PONG_PADDLE_SPEED;
      const right = { y: clampPaddle(state.right.y + axes.right * rightSpeed * dt) };
      if (state.phase === "ready") return { ...state, left, right };
      let ball = {
        ...state.ball,
        x: state.ball.x + state.ball.vx * dt,
        y: state.ball.y + state.ball.vy * dt,
      };
      if (ball.y < ball.r) ball = { ...ball, y: ball.r, vy: Math.abs(ball.vy) };
      if (ball.y > PONG_H - ball.r) ball = { ...ball, y: PONG_H - ball.r, vy: -Math.abs(ball.vy) };
      if (ball.vx < 0 && overlapsPaddle(ball, 10, left.y)) ball = bounce(ball, left.y, 1);
      if (ball.vx > 0 && overlapsPaddle(ball, PONG_W - 18, right.y)) ball = bounce(ball, right.y, -1);
      const moved: PongState = { ...state, left, right, ball };
      if (ball.x < -ball.r) return point(moved, 1);
      if (ball.x > PONG_W + ball.r) return point(moved, 0);
      return moved;
    },
    render(state) {
      return {
        phase: state.phase,
        mode: state.mode,
        width: PONG_W,
        height: PONG_H,
        left: state.left,
        right: state.right,
        ball: state.ball,
        score: state.score,
        winner: state.winner,
        paddle: { w: PONG_PADDLE_W, h: PONG_PADDLE_H, leftX: 10, rightX: PONG_W - 18 },
      };
    },
    pause(state, paused) {
      if (state.phase === "over") return state;
      if (paused) {
        if (state.phase === "paused") return state;
        return { ...state, phase: "paused", pausedFrom: state.phase === "ready" ? "ready" : "playing" };
      }
      if (state.phase !== "paused") return state;
      return { ...state, phase: state.pausedFrom ?? "playing", pausedFrom: null };
    },
    suspended(state) {
      return state.phase === "paused" || state.phase === "over";
    },
    ai(state, held) {
      if (held.kind !== "held" || state.mode !== "pve") return held;
      if (state.ball.x < PONG_W / 2) return { ...held, right: 0 };
      const center = state.right.y + PONG_PADDLE_H / 2;
      const delta = state.ball.y - center;
      const right: PongAxis = Math.abs(delta) < 6 ? 0 : delta > 0 ? 1 : -1;
      return { ...held, right };
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid pong save");
      const state = parsed as Partial<PongState>;
      if (state.format !== "pong-v1" || (state.mode !== "pvp" && state.mode !== "pve")) throw new Error("Invalid pong save");
      if (state.phase !== "ready" && state.phase !== "playing" && state.phase !== "paused" && state.phase !== "over") {
        throw new Error("Invalid pong save");
      }
      if (!Array.isArray(state.score) || state.score.length !== 2) throw new Error("Invalid pong save");
      return state as PongState;
    },
  };
  return engine;
}
