import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { peekDailyDate, peekDailySeed } from "../../core/daily/challenge";
import { readPuzzleStats, writePuzzleStats } from "../../core/puzzle/storage";
import { create2048Engine, type Direction, type Game2048Input, type Game2048State } from "../../games/2048/engine";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = create2048Engine();

function started(state: Game2048State): boolean {
  return state.undo.length > 0 || state.score > 0 || state.phase !== "playing" || state.continued;
}

export function Game2048Board({ onProgressChange }: BoardProps) {
  const { t, locale } = useI18n();
  const [daily] = useState(() => ({ seed: peekDailySeed("2048"), date: peekDailyDate("2048") }));
  const fresh = useCallback(() => engine.initialize({ seed: daily.seed ?? (Date.now() >>> 0 || 1) }), [daily.seed]);
  const session = usePuzzleSession({ engine, createInitial: fresh, started, onProgressChange });
  const origin = useRef<{ x: number; y: number } | null>(null);

  const play = useCallback(
    (input: Game2048Input) => {
      const before = session.getState();
      const next = engine.input(before, input);
      if (next === before) return;
      const stats = readPuzzleStats("2048");
      writePuzzleStats({
        ...stats,
        plays: stats.plays + (before.undo.length === 0 && next.undo.length === 1 ? 1 : 0),
        wins: stats.wins + (!before.achieved && next.achieved ? 1 : 0),
        bestScore: Math.max(stats.bestScore ?? 0, next.score),
      });
      session.commit(next);
    },
    [session],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const direction = (
        { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } as const
      )[event.key as "ArrowLeft"];
      if (!direction) return;
      event.preventDefault();
      play({ type: "move", direction });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play]);

  const stats = readPuzzleStats("2048");
  const best = Math.max(stats.bestScore ?? 0, session.state.score);
  const banner =
    session.state.phase === "won"
      ? t("g2048.won")
      : session.state.phase === "lost"
        ? session.state.achieved
          ? t("g2048.wonStuck")
          : t("g2048.stuck")
        : session.state.continued
          ? t("g2048.keep")
          : t("g2048.help");

  const move = (direction: Direction) => play({ type: "move", direction });

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!origin.current) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    origin.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const grid = useMemo(() => session.state.board, [session.state.board]);

  return (
    <section className="puzzle-layout" data-testid="2048-board">
      {daily.date && <p className="daily-banner" data-testid="daily-banner">{t("daily.banner", { date: daily.date })}</p>}
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            {locale === "zh-Hant" && <div className="latin-name">2048</div>}
            <h2>2048</h2>
          </div>
          <div className="puzzle-scores">
            <span data-testid="2048-score">{t("g2048.score", { score: session.state.score })}</span>
            <span data-testid="2048-best">{t("g2048.best", { best })}</span>
          </div>
        </header>
        <p className="puzzle-status" data-testid="2048-status" role="status">
          {banner}
        </p>
        <div
          className="grid-2048"
          onPointerDown={(event) => {
            origin.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={onPointerUp}
        >
          {grid.map((value, index) => (
            <div key={index} className={`tile-2048 tile-${value || "empty"}`} data-testid={`tile-${index}`}>
              {value || ""}
            </div>
          ))}
        </div>
        <div className="puzzle-bar">
          {(["up", "left", "down", "right"] as const).map((direction) => (
            <button key={direction} type="button" data-testid={`2048-${direction}`} onClick={() => move(direction)}>
              {t(direction === "up" ? "btn.up" : direction === "down" ? "btn.down" : direction === "left" ? "btn.left" : "btn.right")}
            </button>
          ))}
          <button type="button" data-testid="2048-undo" onClick={() => play({ type: "undo" })} disabled={session.state.undo.length === 0}>
            {t("status.undo")}
          </button>
          <button
            type="button"
            data-testid="2048-suggest"
            onClick={() => {
              const suggestion = engine.suggest?.(session.state);
              if (suggestion) play(suggestion);
            }}
          >
            {t("btn.suggest")}
          </button>
          {session.state.phase === "won" && (
            <button type="button" data-testid="2048-continue" onClick={() => play({ type: "continue" })}>
              {t("btn.continue")}
            </button>
          )}
          <button type="button" data-testid="2048-new" onClick={() => session.restart(fresh())}>
            {t("btn.new")}
          </button>
        </div>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          {t("g2048.stats", { plays: stats.plays, wins: stats.wins })}
        </p>
      </div>
    </section>
  );
}
