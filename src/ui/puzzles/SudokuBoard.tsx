import { useCallback, useState } from "react";
import { peekDailyDate, peekDailySeed } from "../../core/daily/challenge";
import { readPuzzleStats, writePuzzleStats } from "../../core/puzzle/storage";
import { createSudokuEngine, sudokuConflicts, type SudokuInput, type SudokuState } from "../../games/sudoku/engine";
import { useI18n } from "../../i18n";
import { presentPhrase } from "../../i18n/present";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = createSudokuEngine();

function started(state: SudokuState): boolean {
  return state.startedAt !== null || state.undo.length > 0 || state.hintsUsed > 0;
}

export function SudokuBoard({ onProgressChange }: BoardProps) {
  const { t, locale } = useI18n();
  const [daily] = useState(() => ({ seed: peekDailySeed("sudoku"), date: peekDailyDate("sudoku") }));
  const fresh = useCallback(() => engine.initialize({ seed: daily.seed ?? (Date.now() >>> 0 || 1) }), [daily.seed]);
  const session = usePuzzleSession({ engine, createInitial: fresh, started, onProgressChange });
  const [selected, setSelected] = useState(0);
  const [notes, setNotes] = useState(false);

  const play = (input: SudokuInput) => {
    const before = session.getState();
    const next = engine.input(before, input);
    if (next === before) return;
    if (!engine.complete(before) && engine.complete(next)) {
      const stats = readPuzzleStats("sudoku");
      const timeMs = next.startedAt !== null && next.finishedAt !== null ? next.finishedAt - next.startedAt : undefined;
      writePuzzleStats({
        ...stats,
        plays: stats.plays + 1,
        wins: stats.wins + 1,
        ...(timeMs !== undefined ? { bestTimeMs: Math.min(stats.bestTimeMs ?? timeMs, timeMs) } : {}),
      });
    }
    session.commit(next);
  };

  const conflicts = sudokuConflicts(session.state.grid);
  const stats = readPuzzleStats("sudoku");
  const validated = engine.validate(session.state).message;
  const message = session.state.message
    ? presentPhrase(locale, session.state.message)
    : validated
      ? presentPhrase(locale, validated)
      : notes
        ? t("sudoku.noteMode")
        : t("sudoku.help");

  return (
    <section className="puzzle-layout" data-testid="sudoku-board">
      {daily.date && <p className="daily-banner" data-testid="daily-banner">{t("daily.banner", { date: daily.date })}</p>}
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            {locale === "zh-Hant" && <div className="latin-name">Sudoku</div>}
            <h2>{t("sudoku.title")}</h2>
          </div>
          <div className="puzzle-scores">
            <span>{t("sudoku.hints", { n: session.state.hintsUsed })}</span>
          </div>
        </header>
        <p className="puzzle-status" data-testid="sudoku-status" role="status">
          {message}
        </p>
        <div className="sudoku-board" role="grid">
          {session.state.grid.map((value, index) => {
            const noteMask = session.state.notes[index] ?? 0;
            return (
              <button
                key={index}
                type="button"
                role="gridcell"
                className={`sudoku-cell${session.state.given[index] ? " given" : ""}${selected === index ? " selected" : ""}${conflicts[index] ? " conflict" : ""}`}
                data-testid={`sudoku-${index}`}
                aria-selected={selected === index}
                onClick={() => setSelected(index)}
              >
                {value !== 0 ? (
                  value
                ) : (
                  <span className="sudoku-notes">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                      <i key={digit}>{noteMask & (1 << digit) ? digit : ""}</i>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="puzzle-bar number-pad">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
            <button
              key={digit}
              type="button"
              data-testid={`sudoku-digit-${digit}`}
              onClick={() => play(notes ? { type: "note", index: selected, digit } : { type: "digit", index: selected, digit })}
            >
              {digit}
            </button>
          ))}
          <button type="button" data-testid="sudoku-erase" onClick={() => play({ type: "digit", index: selected, digit: 0 })}>
            {t("sudoku.erase")}
          </button>
          <button type="button" className={notes ? "active" : undefined} data-testid="sudoku-notes" aria-pressed={notes} onClick={() => setNotes((value) => !value)}>
            {t("sudoku.notes")}
          </button>
          <button type="button" data-testid="sudoku-undo" onClick={() => play({ type: "undo" })}>
            {t("status.undo")}
          </button>
          <button type="button" data-testid="sudoku-hint" onClick={() => play({ type: "hint" })}>
            {t("btn.hint")}
          </button>
          <button type="button" data-testid="sudoku-check" onClick={() => play({ type: "check" })}>
            {t("sudoku.check")}
          </button>
          <button type="button" data-testid="sudoku-new" onClick={() => session.restart(fresh())}>
            {t("sudoku.new")}
          </button>
        </div>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          {t("sudoku.stats", { wins: stats.wins, plays: stats.plays })}
          {stats.bestTimeMs !== undefined ? t("sudoku.best", { sec: Math.floor(stats.bestTimeMs / 1000) }) : ""}
        </p>
      </div>
    </section>
  );
}
