import type { BreakoutFrame } from "../../games/breakout/engine";
import { BREAKOUT_H, BREAKOUT_W } from "../../games/breakout/engine";
import type { PongFrame } from "../../games/pong/engine";
import { PONG_H, PONG_W } from "../../games/pong/engine";
import type { SnakeFrame } from "../../games/snake/engine";
import type { TetrisFrame } from "../../games/tetris/engine";
import { TETRIS_COLS, TETRIS_ROWS } from "../../games/tetris/engine";

interface Tokens {
  readonly ink: string;
  readonly ink2: string;
  readonly paper: string;
  readonly paper2: string;
  readonly accent: string;
  readonly accentDeep: string;
  readonly gold: string;
  readonly goldDeep: string;
  readonly jade: string;
  readonly info: string;
  readonly line: string;
}

const FALLBACK: Tokens = {
  ink: "#211b14",
  ink2: "#5a4f3f",
  paper: "#e7ddc8",
  paper2: "#ded2b7",
  accent: "#a5291f",
  accentDeep: "#7f1f18",
  gold: "#c1972f",
  goldDeep: "#8a5a1f",
  jade: "#46655a",
  info: "#3d5a6c",
  line: "#b7a67f",
};

let tokens: Tokens | null = null;

function readTokens(): Tokens {
  if (tokens) return tokens;
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  tokens = {
    ink: pick("--ink", FALLBACK.ink),
    ink2: pick("--ink-2", FALLBACK.ink2),
    paper: pick("--paper", FALLBACK.paper),
    paper2: pick("--paper-2", FALLBACK.paper2),
    accent: pick("--accent", FALLBACK.accent),
    accentDeep: pick("--accent-deep", FALLBACK.accentDeep),
    gold: pick("--gold", FALLBACK.gold),
    goldDeep: pick("--gold-deep", FALLBACK.goldDeep),
    jade: pick("--jade", FALLBACK.jade),
    info: pick("--info", FALLBACK.info),
    line: pick("--line", FALLBACK.line),
  };
  return tokens;
}

const PIECE = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function colorFor(value: number, palette: Tokens): string {
  const colors = [
    palette.paper,
    palette.accent,
    palette.gold,
    palette.jade,
    palette.accentDeep,
    palette.goldDeep,
    palette.info,
    palette.ink2,
    palette.line,
  ];
  return colors[value] ?? palette.paper;
}

function context(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D | null {
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
  const bitmapW = Math.round(width * dpr);
  const bitmapH = Math.round(height * dpr);
  if (canvas.width !== bitmapW || canvas.height !== bitmapH) {
    canvas.width = bitmapW;
    canvas.height = bitmapH;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function tetrisStage(mode: TetrisFrame["mode"]): { readonly width: number; readonly height: number; readonly cell: number } {
  const cell = mode === "versus" ? 12 : 15;
  const wells = mode === "versus" ? 2 : 1;
  const width = 16 + wells * TETRIS_COLS * cell + (wells - 1) * 12;
  const height = 44 + TETRIS_ROWS * cell + 8;
  return { width, height, cell };
}

export interface TetrisOverlayLabels {
  readonly sideA: string;
  readonly sideB: string;
  readonly paused: string;
  readonly aWins: string;
  readonly bWins: string;
  readonly over: string;
}

const TETRIS_OVERLAY_ZH: TetrisOverlayLabels = {
  sideA: "甲",
  sideB: "乙",
  paused: "暫停",
  aWins: "甲方勝",
  bWins: "乙方勝",
  over: "結束",
};

export function drawTetris(canvas: HTMLCanvasElement, frame: TetrisFrame, overlay: TetrisOverlayLabels = TETRIS_OVERLAY_ZH): void {
  const stage = tetrisStage(frame.mode);
  const ctx = context(canvas, stage.width, stage.height);
  if (!ctx) return;
  const palette = readTokens();
  ctx.clearRect(0, 0, stage.width, stage.height);
  ctx.fillStyle = palette.ink;
  ctx.fillRect(0, 0, stage.width, stage.height);
  frame.wells.forEach((well, index) => {
    const originX = 8 + index * (TETRIS_COLS * stage.cell + 12);
    ctx.fillStyle = palette.paper;
    ctx.font = "12px sans-serif";
    const who = frame.mode === "versus" ? (index === 0 ? overlay.sideA : overlay.sideB) : "";
    ctx.fillText(`${who}${well.held ?? "—"}>${well.next}`, originX, 16);
    ctx.fillStyle = palette.ink2;
    ctx.fillText(`${well.score}`, originX + TETRIS_COLS * stage.cell - 36, 16);
    for (let row = 0; row < TETRIS_ROWS; row += 1) {
      for (let col = 0; col < TETRIS_COLS; col += 1) {
        const value = well.cells[row * TETRIS_COLS + col] ?? 0;
        ctx.globalAlpha = value === 0 ? 0.14 : 1;
        ctx.fillStyle = value === 0 ? palette.paper : colorFor(PIECE.includes(value) ? value : 0, palette);
        ctx.fillRect(originX + col * stage.cell + 1, 28 + row * stage.cell + 1, stage.cell - 2, stage.cell - 2);
      }
    }
    ctx.globalAlpha = 1;
  });
  if (frame.phase === "paused" || frame.phase === "over") {
    ctx.fillStyle = palette.paper;
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(
      frame.phase === "paused" ? overlay.paused : frame.winner === 0 ? overlay.aWins : frame.winner === 1 ? overlay.bWins : overlay.over,
      12,
      stage.height - 10,
    );
  }
}

export function snakeStage(): { readonly width: number; readonly height: number; readonly cell: number } {
  return { width: 20 * 16, height: 16 * 16, cell: 16 };
}

export function drawSnake(canvas: HTMLCanvasElement, frame: SnakeFrame): void {
  const stage = snakeStage();
  const ctx = context(canvas, stage.width, stage.height);
  if (!ctx) return;
  const palette = readTokens();
  ctx.fillStyle = palette.ink;
  ctx.fillRect(0, 0, stage.width, stage.height);
  const colors = [palette.accent, palette.gold];
  frame.snakes.forEach((snake, index) => {
    snake.cells.forEach((cell, cellIndex) => {
      ctx.fillStyle = cellIndex === 0 ? palette.paper : (colors[index] ?? palette.jade);
      ctx.fillRect(cell.col * stage.cell + 1, cell.row * stage.cell + 1, stage.cell - 2, stage.cell - 2);
    });
  });
  if (frame.food) {
    ctx.fillStyle = palette.gold;
    ctx.beginPath();
    ctx.arc(frame.food.col * stage.cell + stage.cell / 2, frame.food.row * stage.cell + stage.cell / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function breakoutStage(): { readonly width: number; readonly height: number } {
  return { width: BREAKOUT_W, height: BREAKOUT_H };
}

export function drawBreakout(canvas: HTMLCanvasElement, frame: BreakoutFrame): void {
  const ctx = context(canvas, frame.width, frame.height);
  if (!ctx) return;
  const palette = readTokens();
  ctx.fillStyle = palette.ink;
  ctx.fillRect(0, 0, frame.width, frame.height);
  for (const brick of frame.bricks) {
    if (!brick.alive && brick.hp <= 0) continue;
    if (!brick.alive) continue;
    ctx.fillStyle = brick.hp > 1 ? palette.gold : palette.accent;
    ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
  }
  ctx.fillStyle = palette.jade;
  ctx.fillRect(frame.paddle.x, frame.paddle.y, frame.paddle.w, frame.paddle.h);
  ctx.fillStyle = palette.paper;
  ctx.beginPath();
  ctx.arc(frame.ball.x, frame.ball.y, frame.ball.r, 0, Math.PI * 2);
  ctx.fill();
}

export function pongStage(): { readonly width: number; readonly height: number } {
  return { width: PONG_W, height: PONG_H };
}

export function drawPong(canvas: HTMLCanvasElement, frame: PongFrame): void {
  const ctx = context(canvas, frame.width, frame.height);
  if (!ctx) return;
  const palette = readTokens();
  ctx.fillStyle = palette.ink;
  ctx.fillRect(0, 0, frame.width, frame.height);
  ctx.strokeStyle = palette.line;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(frame.width / 2, 8);
  ctx.lineTo(frame.width / 2, frame.height - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = palette.paper;
  ctx.fillRect(frame.paddle.leftX, frame.left.y, frame.paddle.w, frame.paddle.h);
  ctx.fillStyle = frame.mode === "pve" ? palette.gold : palette.paper;
  ctx.fillRect(frame.paddle.rightX, frame.right.y, frame.paddle.w, frame.paddle.h);
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(frame.ball.x, frame.ball.y, frame.ball.r, 0, Math.PI * 2);
  ctx.fill();
}
