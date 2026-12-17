import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import { createSnakeEngine, type Direction, type SnakeInput, type SnakeState } from "../../games/snake/engine";
import { useI18n } from "../../i18n";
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
  const { t, locale } = useI18n();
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
      ? t("snake.versus", { a: state.snakes[0]?.score ?? 0, b: state.snakes[1]?.score ?? 0 })
      : t("snake.score", { score: state.snakes[0]?.score ?? 0 });
  const status =
    state.phase === "paused"
      ? t("arcade.paused")
      : state.phase === "over"
        ? state.mode === "versus"
          ? state.winner === 0
            ? t("snake.aWins")
            : state.winner === 1
              ? t("snake.bWins")
              : t("snake.tie")
          : t("snake.crash")
        : state.mode === "versus"
          ? t("snake.helpVersus")
          : t("snake.help");

  const turn = (player: 0 | 1, dir: Direction) => () => apply({ kind: "turn", player, dir });

  return (
    <ArcadeShell
      gameId="snake"
      latin={locale === "en" ? "" : "Snake"}
      title={locale === "en" ? "Snake" : "貪食蛇"}
      status={status}
      scoreLabel={scoreLabel}
      stats={t("arcade.played", { plays: stats.plays, best })}
      stageWidth={stage.width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <button type="button" data-testid="snake-up" onClick={turn(0, "up")}>{t("btn.up")}</button>
      <button type="button" data-testid="snake-left" onClick={turn(0, "left")}>{t("btn.left")}</button>
      <button type="button" data-testid="snake-down" onClick={turn(0, "down")}>{t("btn.down")}</button>
      <button type="button" data-testid="snake-right" onClick={turn(0, "right")}>{t("btn.right")}</button>
      {state.mode === "versus" && (
        <>
          <button type="button" data-testid="snake-p2-up" onClick={turn(1, "up")}>{t("snake.bUp")}</button>
          <button type="button" data-testid="snake-p2-left" onClick={turn(1, "left")}>{t("snake.bLeft")}</button>
          <button type="button" data-testid="snake-p2-down" onClick={turn(1, "down")}>{t("snake.bDown")}</button>
          <button type="button" data-testid="snake-p2-right" onClick={turn(1, "right")}>{t("snake.bRight")}</button>
        </>
      )}
      <button type="button" data-testid="snake-pause" onClick={() => apply({ kind: "pause" })}>
        {state.phase === "paused" ? t("btn.resume") : t("btn.pause")}
      </button>
      <button type="button" data-testid="snake-new" onClick={() => session.restart(engine.initialize({ seed: seed(), mode: state.mode }))}>
        {t("btn.new")}
      </button>
    </ArcadeShell>
  );
}
