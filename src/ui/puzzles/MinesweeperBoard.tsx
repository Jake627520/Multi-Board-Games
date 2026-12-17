import { useCallback, useEffect, useState } from "react";
import { peekDailyDate, peekDailySeed } from "../../core/daily/challenge";
import { readPuzzleStats, writePuzzleStats, type DifficultyStat } from "../../core/puzzle/storage";
import {
  createMinesweeperEngine,
  type Difficulty,
  type MinesweeperState,
} from "../../games/minesweeper/engine";
import { useI18n } from "../../i18n";
import { presentPhrase } from "../../i18n/present";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = createMinesweeperEngine();
const LEVELS: readonly Difficulty[] = ["beginner", "intermediate", "expert"];
const LEVEL_KEY = { beginner: "mine.beginner", intermediate: "mine.intermediate", expert: "mine.expert" } as const;

function started(state: MinesweeperState): boolean {
  return state.status !== "ready" || state.cells.some((cell) => cell.revealed || cell.flagged);
}

function elapsed(state: MinesweeperState, now: number): number {
  if (state.startedAt === null) return 0;
  const end = state.finishedAt ?? now;
  return Math.max(0, Math.floor((end - state.startedAt) / 1000));
}

export function MinesweeperBoard({ onProgressChange }: BoardProps) {
  const { t, locale } = useI18n();
  const [daily] = useState(() => ({ seed: peekDailySeed("minesweeper"), date: peekDailyDate("minesweeper") }));
  const fresh = useCallback(
    (difficulty: Difficulty = "beginner") => engine.initialize({ difficulty, seed: daily.seed ?? (Date.now() >>> 0 || 1) }),
    [daily.seed],
  );
  const session = usePuzzleSession({ engine, createInitial: () => fresh(), started, onProgressChange });
  const [flagMode, setFlagMode] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (session.state.status !== "playing") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session.state.status]);

  const play = (next: MinesweeperState, before: MinesweeperState) => {
    if (
      before.status !== "won" &&
      before.status !== "lost" &&
      (next.status === "won" || next.status === "lost")
    ) {
      const stats = readPuzzleStats("minesweeper");
      const key = next.difficulty;
      const previous: DifficultyStat = stats.byDifficulty?.[key] ?? { plays: 0, wins: 0 };
      const timeMs =
        next.startedAt !== null && next.finishedAt !== null ? next.finishedAt - next.startedAt : undefined;
      const won = next.status === "won";
      const bestTimeMs =
        won && timeMs !== undefined ? Math.min(previous.bestTimeMs ?? timeMs, timeMs) : previous.bestTimeMs;
      const byDifficulty = {
        ...stats.byDifficulty,
        [key]: {
          plays: previous.plays + 1,
          wins: previous.wins + (won ? 1 : 0),
          ...(bestTimeMs !== undefined ? { bestTimeMs } : {}),
        },
      };
      writePuzzleStats({
        ...stats,
        plays: stats.plays + 1,
        wins: stats.wins + (won ? 1 : 0),
        ...(bestTimeMs !== undefined ? { bestTimeMs: Math.min(stats.bestTimeMs ?? bestTimeMs, bestTimeMs) } : {}),
        byDifficulty,
      });
    }
    session.commit(next);
  };

  const onCell = (row: number, col: number) => {
    const before = session.getState();
    const cell = before.cells[row * before.cols + col];
    const input =
      flagMode
        ? ({ type: "flag", row, col } as const)
        : cell?.revealed
          ? ({ type: "chord", row, col } as const)
          : ({ type: "reveal", row, col } as const);
    const next = engine.input(before, input);
    if (next !== before) play(next, before);
  };

  const stats = readPuzzleStats("minesweeper");
  const beginner = stats.byDifficulty?.beginner;

  return (
    <section className="puzzle-layout" data-testid="minesweeper-board">
      {daily.date && <p className="daily-banner" data-testid="daily-banner">{t("daily.banner", { date: daily.date })}</p>}
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            {locale === "zh-Hant" && <div className="latin-name">Minesweeper</div>}
            <h2>{t("mine.title")}</h2>
          </div>
          <div className="puzzle-scores">
            <span data-testid="mine-timer">{t("mine.seconds", { n: elapsed(session.state, now) })}</span>
            <span>{t("mine.flags", { flags: session.state.cells.filter((cell) => cell.flagged).length, mines: session.state.mineCount })}</span>
          </div>
        </header>
        <p className="puzzle-status" data-testid="mine-status" role="status">
          {presentPhrase(locale, engine.validate(session.state).message ?? "") ||
            (session.state.status === "ready" ? t("mine.ready") : t("mine.play"))}
        </p>
        <div className="puzzle-bar">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className={session.state.difficulty === level ? "active" : undefined}
              data-testid={`mine-${level}`}
              onClick={() => session.restart(fresh(level))}
            >
              {t(LEVEL_KEY[level])}
            </button>
          ))}
          <button
            type="button"
            className={flagMode ? "active" : undefined}
            data-testid="mine-flag-mode"
            aria-pressed={flagMode}
            onClick={() => setFlagMode((value) => !value)}
          >
            {t("mine.flag")}
          </button>
          <button
            type="button"
            data-testid="mine-hint"
            onClick={() => {
              const before = session.getState();
              const next = engine.input(before, { type: "hint" });
              if (next !== before) play(next, before);
            }}
          >
            {t("btn.hint")}
          </button>
        </div>
        <div className="mine-scroll">
          <div
            className={`mine-board mine-${session.state.difficulty}`}
            style={{ gridTemplateColumns: `repeat(${session.state.cols}, minmax(28px, 1fr))` }}
          >
            {session.state.cells.map((cell, index) => {
              const row = Math.floor(index / session.state.cols);
              const col = index % session.state.cols;
              const label = cell.flagged ? t("mine.cellFlag") : cell.revealed ? (cell.mine ? t("mine.cellMine") : cell.adjacent || "") : "";
              return (
                <button
                  key={index}
                  type="button"
                  className={`mine-cell${cell.revealed ? " open" : ""}${cell.flagged ? " flag" : ""}${cell.revealed && cell.mine ? " mine" : ""}`}
                  data-testid={`mine-${row}-${col}`}
                  disabled={session.state.status === "won" || session.state.status === "lost"}
                  onClick={() => onCell(row, col)}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    const before = session.getState();
                    const next = engine.input(before, { type: "flag", row, col });
                    if (next !== before) play(next, before);
                  }}
                  onDoubleClick={(event) => {
                    event.preventDefault();
                    const before = session.getState();
                    const next = engine.input(before, { type: "chord", row, col });
                    if (next !== before) play(next, before);
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <p className="puzzle-note">{t("mine.note")}</p>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          {t("mine.stats", { wins: stats.wins, plays: stats.plays })}
          {beginner?.bestTimeMs !== undefined ? t("mine.best", { sec: Math.floor(beginner.bestTimeMs / 1000) }) : ""}
        </p>
      </div>
    </section>
  );
}
