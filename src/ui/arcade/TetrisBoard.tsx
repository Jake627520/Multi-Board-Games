import { useEffect, useRef } from "react";
import { readArcadeStats } from "../../core/realtime/storage";
import {
  createTetrisEngine,
  tetrisPreviewRows,
  TETRIS_IDLE,
  type PieceId,
  type TetrisInput,
  type TetrisState,
} from "../../games/tetris/engine";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { cueTetris } from "../sound/arcade-cues";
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
  const { t, locale } = useI18n();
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
        .map((well) => (well.active ? `r${well.active.row}c${well.active.col}o${well.active.rot}` : "x"))
        .join(";"),
    }),
    draw: (canvas, state) =>
      drawTetris(canvas, engine.render(state), {
        sideA: t("arcade.p1"),
        sideB: t("arcade.p2"),
        paused: t("arcade.overlayPaused"),
        aWins: t("arcade.aWins"),
        bWins: t("arcade.bWins"),
        over: t("arcade.over"),
      }),
    onStep: cueTetris,
    onProgressChange,
    rootRef,
    canvasRef,
  });

  const apply = session.apply;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " && event.target instanceof HTMLButtonElement) return;
      const key = event.key.toLowerCase();
      const tap = (player: 0 | 1, action: "left" | "right" | "rotate" | "rotateCCW" | "hard" | "hold" | "pause") => {
        event.preventDefault();
        apply({ kind: "tap", player, action });
      };
      if (event.key === "ArrowLeft") tap(0, "left");
      else if (event.key === "ArrowRight") tap(0, "right");
      else if (event.key === "ArrowUp") tap(0, "rotate");
      else if (key === "z" || event.key === "Control") tap(0, "rotateCCW");
      else if (key === "c" || event.key === "Shift") tap(0, "hold");
      else if (event.key === " ") tap(0, "hard");
      else if (key === "a") tap(1, "left");
      else if (key === "d") tap(1, "right");
      else if (key === "w") tap(1, "rotate");
      else if (key === "e") tap(1, "rotateCCW");
      else if (key === "q") tap(1, "hard");
      else if (key === "x") tap(1, "hold");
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
      ? t("tetris.versus", { a: state.wells[0]?.score ?? 0, b: state.wells[1]?.score ?? 0 })
      : t("tetris.score", { score: state.wells[0]?.score ?? 0, lines: state.wells[0]?.lines ?? 0 });
  const status =
    state.phase === "paused"
      ? t("arcade.paused")
      : state.phase === "over"
        ? state.mode === "versus"
          ? state.winner === 0
            ? t("tetris.aWins")
            : state.winner === 1
              ? t("tetris.bWins")
              : t("tetris.both")
          : t("tetris.top")
        : state.mode === "versus"
          ? t("tetris.helpVersus")
          : t("tetris.help");

  const tap = (player: 0 | 1, action: "left" | "right" | "rotate" | "rotateCCW" | "hard" | "hold") => () =>
    apply({ kind: "tap", player, action });

  return (
    <ArcadeShell
      gameId="tetris"
      latin={locale === "en" ? "" : "Tetris"}
      title={locale === "en" ? "Tetris" : "俄羅斯方塊"}
      status={status}
      scoreLabel={scoreLabel}
      stats={t("arcade.played", { plays: stats.plays, best })}
      stageWidth={stage.width}
      rootRef={rootRef}
      canvasRef={canvasRef}
    >
      <div className="tetris-previews">
        {state.wells.map((well, index) => (
          <PiecePreview
            key={index}
            id={well.held}
            testId={index === 0 ? "tetris-held" : "tetris-p2-held"}
            label={state.mode === "versus" ? (index === 0 ? t("tetris.holdA") : t("tetris.holdB")) : t("tetris.hold")}
          />
        ))}
      </div>
      <button type="button" data-testid="tetris-left" onClick={tap(0, "left")}>{t("btn.left")}</button>
      <button type="button" data-testid="tetris-right" onClick={tap(0, "right")}>{t("btn.right")}</button>
      <button type="button" data-testid="tetris-rotate" onClick={tap(0, "rotate")}>{t("tetris.rotate")}</button>
      <button type="button" data-testid="tetris-rotate-ccw" onClick={tap(0, "rotateCCW")}>{t("tetris.rotateCcw")}</button>
      <button type="button" data-testid="tetris-hold" onClick={tap(0, "hold")}>{t("tetris.hold")}</button>
      <HoldButton testId="tetris-soft" label={t("tetris.soft")} onDown={() => setSoft(0, true)} onUp={() => setSoft(0, false)} />
      <button type="button" data-testid="tetris-drop" onClick={tap(0, "hard")}>{t("tetris.hard")}</button>
      {state.mode === "versus" && (
        <>
          <button type="button" data-testid="tetris-p2-left" onClick={tap(1, "left")}>{t("tetris.bLeft")}</button>
          <button type="button" data-testid="tetris-p2-right" onClick={tap(1, "right")}>{t("tetris.bRight")}</button>
          <button type="button" data-testid="tetris-p2-rotate" onClick={tap(1, "rotate")}>{t("tetris.bRotate")}</button>
          <button type="button" data-testid="tetris-p2-rotate-ccw" onClick={tap(1, "rotateCCW")}>{t("tetris.bCcw")}</button>
          <button type="button" data-testid="tetris-p2-hold" onClick={tap(1, "hold")}>{t("tetris.bHold")}</button>
          <button type="button" data-testid="tetris-p2-drop" onClick={tap(1, "hard")}>{t("tetris.bDrop")}</button>
        </>
      )}
      <button type="button" data-testid="tetris-pause" onClick={() => apply({ kind: "tap", player: 0, action: "pause" })}>
        {state.phase === "paused" ? t("btn.resume") : t("btn.pause")}
      </button>
      <button
        type="button"
        data-testid="tetris-practice"
        onClick={() => session.restart(engine.initialize({ seed: 1, mode: state.mode, preset: "line" }))}
      >
        {t("tetris.practice")}
      </button>
      <button type="button" data-testid="tetris-new" onClick={() => session.restart(engine.initialize({ seed: seed(), mode: state.mode }))}>
        {t("btn.new")}
      </button>
    </ArcadeShell>
  );
}

function PiecePreview(props: { readonly id: PieceId | null; readonly testId: string; readonly label: string }) {
  const rows = props.id ? tetrisPreviewRows(props.id) : [];
  return (
    <div className="tetris-preview" data-testid={props.testId} data-piece={props.id ?? ""}>
      <span className="tetris-preview-label">{props.label}</span>
      <div className="tetris-preview-box" aria-hidden="true">
        {props.id ? (
          rows.map((row, rowIndex) => (
            <div key={rowIndex} className="tetris-preview-row">
              {row.map((cell, colIndex) => (
                <span key={colIndex} className={cell ? "tetris-mini on" : "tetris-mini"} />
              ))}
            </div>
          ))
        ) : (
          <span className="tetris-preview-empty">—</span>
        )}
      </div>
    </div>
  );
}
