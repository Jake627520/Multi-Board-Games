import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import { createSnakeEngine, type Direction, type SnakeInput, type SnakeState } from "../../games/snake/engine";
import type { BoardProps } from "../board-props";
import { cueSnake } from "../sound/arcade-cues";
import { ArcadeShell } from "./ArcadeShell";
import { drawSnake, snakeStage } from "./draw";
import { readFreshOrSaved, useArcadeSession } from "./useArcadeSession";

const engine = createSnakeEngine();
const held = { kind: "held" } as const satisfies SnakeInput;

function seed(): number {
  return Date.now() >>> 0 || 1;
}

function started(state: SnakeState): boolean {
  return state.ticks > 0 || state.foods > 0 || state.phase !== "playing";
}

export function SnakeBoard({ onProgressChange, initialMode }: BoardProps) {
  const mode = initialMode === "pvp" ? "versus" : "solo";
  const heldRef = useRef<SnakeInput>(held);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const session = useArcadeSession({
    engine,
    createInitial: () => readFreshOrSaved(engine, () => engine.initialize({ seed: seed(), mode })),
    heldRef,
    started,
    completed: (state) => state.phase === "over",
    resultOf: (state) => ({
      won: state.winner === 0,
      score: state.snakes.reduce((sum, snake) => Math.max(sum, snake.score), 0),
    }),
    markers: (state) => ({
      phase: state.phase,
      mode: state.mode,
      score: state.snakes.map((snake) => String(snake.score)).join("-"),
      detail: state.snakes
        .map((snake) => {
          const head = snake.cells[0];
          return head ? `r${head.row}c${head.col}:${snake.dir}` : "x";
        })
        .join(";"),
    }),
    draw: (canvas, state) => drawSnake(canvas, engine.render(state)),
    onStep: cueSnake,
    onProgressChange,
    rootRef,
    canvasRef,
  });

  const apply = session.apply;
  useEffect(() => {
    const dirs: Record<string, { player: 0 | 1; dir: Direction }> = {
      arrowleft: { player: 0, dir: "left" },
      arrowright: { player: 0, dir: "right" },
      arrowup: { player: 0, dir: "up" },
      arrowdown: { player: 0, dir: "down" },
      a: { player: 1, dir: "left" },
      d: { player: 1, dir: "right" },
      w: { player: 1, dir: "up" },
      s: { player: 1, dir: "down" },
    };
    const onKey = (event: KeyboardEvent) => {
      const mapped = dirs[event.key.toLowerCase()];
      if (mapped) {
        event.preventDefault();
        apply({ kind: "turn", player: mapped.player, dir: mapped.dir });
        return;
      }
      if (event.key.toLowerCase() === "p" || event.key === "Escape") {
        event.preventDefault();
        apply({ kind: "pause" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [apply]);

  const state = session.state;
  const stage = snakeStage();
  const stats = readArcadeStats("snake");
  const best = Math.max(stats.bestScore ?? 0, ...state.snakes.map((snake) => snake.score));
  const scoreLabel =
    state.mode === "versus"
      ? `甲 ${state.snakes[0]?.score ?? 0} · 乙 ${state.snakes[1]?.score ?? 0}`
      : `分數 ${state.snakes[0]?.score ?? 0}`;
  const status =
    state.phase === "paused"
      ? "已暫停。"
      : state.phase === "over"
        ? state.mode === "versus"
          ? state.winner === 0
            ? "甲方勝。"
            : state.winner === 1
              ? "乙方勝。"
              : "同時撞上。"
          : "撞上了。"
        : state.mode === "versus"
          ? "甲用方向鍵，乙用 W A S D。吃得越多越快。P 暫停。"
          : "方向鍵轉彎。吃到食物會變長、變快。P 暫停。";

  const turn = (player: 0 | 1, dir: Direction) => () => apply({ kind: "turn", player, dir });

  return (
    <ArcadeShell
      gameId="snake"
      latin="Snake"
      title="貪食蛇"
      status={status}
      scoreLabel={scoreLabel}
      stats={`已玩 ${stats.plays} 局 · 最高 ${best}`}
      stageWidth={stage.width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <button type="button" data-testid="snake-up" onClick={turn(0, "up")}>上</button>
      <button type="button" data-testid="snake-left" onClick={turn(0, "left")}>左</button>
      <button type="button" data-testid="snake-down" onClick={turn(0, "down")}>下</button>
      <button type="button" data-testid="snake-right" onClick={turn(0, "right")}>右</button>
      {state.mode === "versus" && (
        <>
          <button type="button" data-testid="snake-p2-up" onClick={turn(1, "up")}>乙上</button>
          <button type="button" data-testid="snake-p2-left" onClick={turn(1, "left")}>乙左</button>
          <button type="button" data-testid="snake-p2-down" onClick={turn(1, "down")}>乙下</button>
          <button type="button" data-testid="snake-p2-right" onClick={turn(1, "right")}>乙右</button>
        </>
      )}
      <button type="button" data-testid="snake-pause" onClick={() => apply({ kind: "pause" })}>
        {state.phase === "paused" ? "繼續" : "暫停"}
      </button>
      <button type="button" data-testid="snake-new" onClick={() => session.restart(engine.initialize({ seed: seed(), mode: state.mode }))}>
        新遊戲
      </button>
    </ArcadeShell>
  );
}
