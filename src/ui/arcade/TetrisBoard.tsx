import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import {
  createTetrisEngine,
  TETRIS_IDLE,
  type TetrisInput,
  type TetrisState,
} from "../../games/tetris/engine";
import type { BoardProps } from "../board-props";
import { ArcadeShell, HoldButton } from "./ArcadeShell";
import { drawTetris, tetrisStage } from "./draw";
import { readFreshOrSaved, useArcadeSession } from "./useArcadeSession";

const engine = createTetrisEngine();

function seed(): number {
  return Date.now() >>> 0 || 1;
}

function started(state: TetrisState): boolean {
  return state.tick > 0 || state.phase !== "playing" || state.wells.some((well) => well.score > 0 || well.lines > 0);
}

export function TetrisBoard({ onProgressChange, initialMode }: BoardProps) {
  const mode = initialMode === "pvp" ? "versus" : "solo";
  const heldRef = useRef<TetrisInput>(TETRIS_IDLE);
  const soft = useRef<[boolean, boolean]>([false, false]);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const setSoft = (player: 0 | 1, down: boolean) => {
    soft.current[player] = down;
    heldRef.current = { kind: "held", soft: [soft.current[0], soft.current[1]] };
  };

  const session = useArcadeSession({
    engine,
    createInitial: () => readFreshOrSaved(engine, () => engine.initialize({ seed: seed(), mode })),
    heldRef,
    started,
    completed: (state) => state.phase === "over",
    resultOf: (state) => ({
      won: state.winner === 0,
      score: state.wells.reduce((sum, well) => Math.max(sum, well.score), 0),
    }),
    markers: (state) => ({
      phase: state.phase,
      mode: state.mode,
      score: state.wells.map((well) => String(well.score)).join("-"),
      detail: state.wells
        .map((well) => (well.active ? `r${well.active.row}c${well.active.col}` : "x"))
        .join(";"),
    }),
    draw: (canvas, state) => drawTetris(canvas, engine.render(state)),
    onProgressChange,
    rootRef,
    canvasRef,
  });

  const apply = session.apply;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " && event.target instanceof HTMLButtonElement) return;
      const key = event.key.toLowerCase();
      const tap = (player: 0 | 1, action: "left" | "right" | "rotate" | "hard" | "pause") => {
        event.preventDefault();
        apply({ kind: "tap", player, action });
      };
      if (event.key === "ArrowLeft") tap(0, "left");
      else if (event.key === "ArrowRight") tap(0, "right");
      else if (event.key === "ArrowUp") tap(0, "rotate");
      else if (event.key === " ") tap(0, "hard");
      else if (key === "a") tap(1, "left");
      else if (key === "d") tap(1, "right");
      else if (key === "w") tap(1, "rotate");
      else if (key === "q") tap(1, "hard");
      else if (key === "p" || event.key === "Escape") tap(0, "pause");
      else if (event.key === "ArrowDown") {
        event.preventDefault();
        setSoft(0, true);
      } else if (key === "s") {
        event.preventDefault();
        setSoft(1, true);
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown") setSoft(0, false);
      if (event.key.toLowerCase() === "s") setSoft(1, false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", up);
    };
  }, [apply]);

  const state = session.state;
  const stage = tetrisStage(state.mode);
  const stats = readArcadeStats("tetris");
  const best = Math.max(stats.bestScore ?? 0, ...state.wells.map((well) => well.score));
  const scoreLabel =
    state.mode === "versus"
      ? `甲 ${state.wells[0]?.score ?? 0} · 乙 ${state.wells[1]?.score ?? 0}`
      : `分數 ${state.wells[0]?.score ?? 0} · 行 ${state.wells[0]?.lines ?? 0}`;
  const status =
    state.phase === "paused"
      ? "已暫停。"
      : state.phase === "over"
        ? state.mode === "versus"
          ? state.winner === 0
            ? "甲方勝。"
            : state.winner === 1
              ? "乙方勝。"
              : "雙方都頂到了。"
          : "頂到了。"
        : state.mode === "versus"
          ? "甲用方向鍵，乙用 A D W Q。P 暫停。"
          : "方向鍵移動，上旋轉，空白硬降。P 暫停。";

  const tap = (player: 0 | 1, action: "left" | "right" | "rotate" | "hard") => () => apply({ kind: "tap", player, action });

  return (
    <ArcadeShell
      gameId="tetris"
      latin="Tetris"
      title="俄羅斯方塊"
      status={status}
      scoreLabel={scoreLabel}
      stats={`已玩 ${stats.plays} 局 · 最高 ${best}`}
      stageWidth={stage.width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <button type="button" data-testid="tetris-left" onClick={tap(0, "left")}>左</button>
      <button type="button" data-testid="tetris-right" onClick={tap(0, "right")}>右</button>
      <button type="button" data-testid="tetris-rotate" onClick={tap(0, "rotate")}>轉</button>
      <HoldButton testId="tetris-soft" label="緩降" onDown={() => setSoft(0, true)} onUp={() => setSoft(0, false)} />
      <button type="button" data-testid="tetris-drop" onClick={tap(0, "hard")}>硬降</button>
      {state.mode === "versus" && (
        <>
          <button type="button" data-testid="tetris-p2-left" onClick={tap(1, "left")}>乙左</button>
          <button type="button" data-testid="tetris-p2-right" onClick={tap(1, "right")}>乙右</button>
          <button type="button" data-testid="tetris-p2-rotate" onClick={tap(1, "rotate")}>乙轉</button>
          <button type="button" data-testid="tetris-p2-drop" onClick={tap(1, "hard")}>乙降</button>
        </>
      )}
      <button type="button" data-testid="tetris-pause" onClick={() => apply({ kind: "tap", player: 0, action: "pause" })}>
        {state.phase === "paused" ? "繼續" : "暫停"}
      </button>
      <button
        type="button"
        data-testid="tetris-practice"
        onClick={() => session.restart(engine.initialize({ seed: 1, mode: state.mode, preset: "line" }))}
      >
        練習
      </button>
      <button type="button" data-testid="tetris-new" onClick={() => session.restart(engine.initialize({ seed: seed(), mode: state.mode }))}>
        新遊戲
      </button>
    </ArcadeShell>
  );
}
