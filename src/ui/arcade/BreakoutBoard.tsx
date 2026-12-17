import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import { createBreakoutEngine, type BreakoutInput, type BreakoutState } from "../../games/breakout/engine";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { cueBreakout } from "../sound/arcade-cues";
import { ArcadeShell, HoldButton } from "./ArcadeShell";
import { breakoutStage, drawBreakout } from "./draw";
import { readFreshOrSaved, useArcadeSession } from "./useArcadeSession";

const engine = createBreakoutEngine();

function started(state: BreakoutState): boolean {
  return state.phase !== "ready" || state.score > 0 || state.lives < 3 || state.level > 1;
}

export function BreakoutBoard({ onProgressChange }: BoardProps) {
  const { t, locale } = useI18n();
  const heldRef = useRef<BreakoutInput>({ kind: "held", dir: 0 });
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const session = useArcadeSession({
    engine,
    createInitial: () => readFreshOrSaved(engine, () => engine.initialize()),
    heldRef,
    started,
    completed: (state) => state.phase === "over" || state.phase === "won",
    resultOf: (state) => ({ won: state.phase === "won", score: state.score }),
    markers: (state) => ({
      phase: state.phase,
      mode: "solo",
      score: String(state.score),
      detail: `${Math.round(state.ball.x)},${Math.round(state.ball.y)}`,
    }),
    draw: (canvas, state) => drawBreakout(canvas, engine.render(state)),
    onStep: cueBreakout,
    onProgressChange,
    rootRef,
    canvasRef,
  });

  const apply = session.apply;
  const setDir = (dir: -1 | 0 | 1) => {
    heldRef.current = { kind: "held", dir };
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        setDir(-1);
      } else if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        setDir(1);
      } else if (event.key === " " || event.key === "Enter") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        apply({ kind: "launch" });
      } else if (event.key.toLowerCase() === "p" || event.key === "Escape") {
        event.preventDefault();
        apply({ kind: "pause" });
      }
    };
    const up = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(event.key)) setDir(0);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", up);
    };
  }, [apply]);

  const state = session.state;
  const stats = readArcadeStats("breakout");
  const best = Math.max(stats.bestScore ?? 0, state.score);
  const status =
    state.phase === "paused"
      ? t("arcade.paused")
      : state.phase === "won"
        ? t("breakout.clear")
        : state.phase === "over"
          ? t("breakout.lost")
          : state.phase === "ready"
            ? t("breakout.ready", { level: state.level })
            : t("breakout.play", { level: state.level, lives: state.lives });

  return (
    <ArcadeShell
      gameId="breakout"
      latin={locale === "en" ? "" : "Breakout"}
      title={locale === "en" ? "Breakout" : "打磚塊"}
      status={status}
      scoreLabel={t("breakout.score", { score: state.score, lives: state.lives })}
      stats={t("breakout.stats", { plays: stats.plays, wins: stats.wins, best })}
      stageWidth={breakoutStage().width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <HoldButton testId="breakout-left" label={t("btn.left")} onDown={() => setDir(-1)} onUp={() => setDir(0)} />
      <HoldButton testId="breakout-right" label={t("btn.right")} onDown={() => setDir(1)} onUp={() => setDir(0)} />
      <button type="button" data-testid="breakout-launch" onClick={() => apply({ kind: "launch" })}>
        {t("breakout.serve")}
      </button>
      <button type="button" data-testid="breakout-pause" onClick={() => apply({ kind: "pause" })}>
        {state.phase === "paused" ? t("btn.resume") : t("btn.pause")}
      </button>
      <button type="button" data-testid="breakout-new" onClick={() => session.restart(engine.initialize())}>
        {t("btn.new")}
      </button>
    </ArcadeShell>
  );
}
