import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import { createPongEngine, PONG_IDLE, type PongAxis, type PongInput, type PongState } from "../../games/pong/engine";
import type { BoardProps } from "../board-props";
import { cuePong } from "../sound/arcade-cues";
import { ArcadeShell, HoldButton } from "./ArcadeShell";
import { drawPong, pongStage } from "./draw";
import { readFreshOrSaved, useArcadeSession } from "./useArcadeSession";

const engine = createPongEngine();

function seed(): number {
  return Date.now() >>> 0 || 1;
}

function started(state: PongState): boolean {
  return state.phase !== "ready" || state.score[0] > 0 || state.score[1] > 0;
}

export function PongBoard({ onProgressChange, initialMode }: BoardProps) {
  const mode = initialMode === "pve" ? "pve" : "pvp";
  const axes = useRef<{ left: PongAxis; right: PongAxis }>({ left: 0, right: 0 });
  const heldRef = useRef<PongInput>(PONG_IDLE);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const setAxis = (side: "left" | "right", value: PongAxis) => {
    axes.current = { ...axes.current, [side]: value };
    heldRef.current = { kind: "held", left: axes.current.left, right: axes.current.right };
  };

  const session = useArcadeSession({
    engine,
    createInitial: () => readFreshOrSaved(engine, () => engine.initialize({ seed: seed(), mode })),
    heldRef,
    started,
    completed: (state) => state.phase === "over",
    resultOf: (state) => ({ won: state.winner === 0, score: state.score[0] }),
    markers: (state) => ({
      phase: state.phase,
      mode: state.mode,
      score: `${state.score[0]}-${state.score[1]}`,
      detail: `${Math.round(state.ball.x)},${Math.round(state.ball.y)};${Math.round(state.right.y)}`,
    }),
    draw: (canvas, state) => drawPong(canvas, engine.render(state)),
    onStep: cuePong,
    onProgressChange,
    rootRef,
    canvasRef,
  });

  const apply = session.apply;
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "w") setAxis("left", -1);
      else if (key === "s") setAxis("left", 1);
      else if (event.key === "ArrowUp") setAxis("right", -1);
      else if (event.key === "ArrowDown") setAxis("right", 1);
      else if (event.key === " " || event.key === "Enter") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        apply({ kind: "launch" });
        return;
      } else if (key === "p" || event.key === "Escape") {
        event.preventDefault();
        apply({ kind: "pause" });
        return;
      } else return;
      event.preventDefault();
    };
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "w" || key === "s") setAxis("left", 0);
      if (event.key === "ArrowUp" || event.key === "ArrowDown") setAxis("right", 0);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [apply]);

  const state = session.state;
  const stats = readArcadeStats("pong");
  const status =
    state.phase === "paused"
      ? "已暫停。"
      : state.phase === "over"
        ? state.winner === 0
          ? "左邊勝。"
          : "右邊勝。"
        : state.phase === "ready"
          ? state.mode === "pve"
            ? "你在左邊（W S）。空白鍵發球。先得 7 分。"
            : "左 W S，右方向鍵。空白鍵發球。先得 7 分。"
          : `${state.score[0]} : ${state.score[1]}。P 暫停。`;

  return (
    <ArcadeShell
      gameId="pong"
      latin="Pong"
      title="乒乓球"
      status={status}
      scoreLabel={`${state.score[0]} : ${state.score[1]}`}
      stats={`已玩 ${stats.plays} 局 · 左邊勝 ${stats.wins}`}
      stageWidth={pongStage().width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <HoldButton testId="pong-left-up" label="左上" onDown={() => setAxis("left", -1)} onUp={() => setAxis("left", 0)} />
      <HoldButton testId="pong-left-down" label="左下" onDown={() => setAxis("left", 1)} onUp={() => setAxis("left", 0)} />
      {state.mode === "pvp" && (
        <>
          <HoldButton testId="pong-right-up" label="右上" onDown={() => setAxis("right", -1)} onUp={() => setAxis("right", 0)} />
          <HoldButton testId="pong-right-down" label="右下" onDown={() => setAxis("right", 1)} onUp={() => setAxis("right", 0)} />
        </>
      )}
      <button type="button" data-testid="pong-launch" onClick={() => apply({ kind: "launch" })}>
        發球
      </button>
      <button type="button" data-testid="pong-pause" onClick={() => apply({ kind: "pause" })}>
        {state.phase === "paused" ? "繼續" : "暫停"}
      </button>
      <button
        type="button"
        data-testid="pong-new"
        onClick={() => {
          axes.current = { left: 0, right: 0 };
          heldRef.current = PONG_IDLE;
          session.restart(engine.initialize({ seed: seed(), mode: state.mode }));
        }}
      >
        新遊戲
      </button>
    </ArcadeShell>
  );
}
