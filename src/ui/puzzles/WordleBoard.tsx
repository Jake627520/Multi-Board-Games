import { useCallback, useEffect } from "react";
import { readPuzzleStats, writePuzzleStats } from "../../core/puzzle/storage";
import {
  createWordleEngine,
  localDate,
  yesterday,
  type LetterMark,
  type WordleInput,
  type WordleState,
} from "../../games/wordle/engine";
import { useI18n } from "../../i18n";
import { presentPhrase } from "../../i18n/present";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = createWordleEngine();
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

function started(state: WordleState): boolean {
  return state.guesses.length > 0 || state.current.length > 0;
}

function keyboardMark(state: WordleState, letter: string): LetterMark | "unused" {
  let mark: LetterMark | "unused" = "unused";
  state.guesses.forEach((guess, row) => {
    for (let index = 0; index < guess.length; index += 1) {
      if (guess[index] !== letter) continue;
      const next = state.marks[row]?.[index] ?? "absent";
      if (next === "correct" || (next === "present" && mark !== "correct") || mark === "unused") mark = next;
    }
  });
  return mark;
}

export function WordleBoard({ onProgressChange }: BoardProps) {
  const { t, locale } = useI18n();
  const freshDaily = useCallback(() => engine.initialize({ mode: "daily", date: localDate() }), []);
  const session = usePuzzleSession({ engine, createInitial: freshDaily, started, onProgressChange });

  const play = (input: WordleInput) => {
    const before = session.getState();
    const next = engine.input(before, input);
    if (next === before) return;
    if (before.status === "playing" && next.status !== "playing") {
      const stats = readPuzzleStats("wordle");
      const won = next.status === "won";
      if (next.mode === "daily" && stats.lastPlayedOn !== next.date) {
        const distribution = [...(stats.guessDistribution ?? [0, 0, 0, 0, 0, 0])];
        if (won) {
          const slot = next.guesses.length - 1;
          distribution[slot] = (distribution[slot] ?? 0) + 1;
        }
        const continued = stats.lastPlayedOn === yesterday(next.date);
        const currentStreak = won ? (continued ? (stats.currentStreak ?? 0) + 1 : 1) : 0;
        writePuzzleStats({
          ...stats,
          plays: stats.plays + 1,
          wins: stats.wins + (won ? 1 : 0),
          currentStreak,
          bestStreak: Math.max(stats.bestStreak ?? 0, currentStreak),
          lastPlayedOn: next.date,
          guessDistribution: distribution,
        });
      } else if (next.mode === "practice") {
        writePuzzleStats({ ...stats, plays: stats.plays + 1, wins: stats.wins + (won ? 1 : 0) });
      }
    }
    session.commit(next);
  };

  const playRef = useCallback((input: WordleInput) => play(input), [session.state]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter") playRef({ type: "submit" });
      else if (event.key === "Backspace") playRef({ type: "backspace" });
      else if (/^[a-zA-Z]$/.test(event.key)) playRef({ type: "type", letter: event.key });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playRef]);

  const stats = readPuzzleStats("wordle");
  const rows = Array.from({ length: 6 }, (_, row) => {
    const guess = session.state.guesses[row] ?? (row === session.state.guesses.length ? session.state.current : "");
    const marks = session.state.marks[row];
    return { guess, marks };
  });

  return (
    <section className="puzzle-layout" data-testid="wordle-board">
      <div className="puzzle-panel wordle-panel">
        <header className="puzzle-head">
          <div>
            {locale === "zh-Hant" && <div className="latin-name">Wordle</div>}
            <h2>{t("wordle.title")}</h2>
          </div>
          <div className="puzzle-scores">
            <span>{session.state.mode === "daily" ? session.state.date : t("wordle.practice")}</span>
          </div>
        </header>
        <p className="puzzle-status" data-testid="wordle-status" role="status">
          {session.state.message ? presentPhrase(locale, session.state.message) : t("wordle.help")}
        </p>
        <div className="wordle-grid">
          {rows.map((row, rowIndex) => (
            <div key={rowIndex} className="wordle-row" data-testid={`wordle-row-${rowIndex}`}>
              {Array.from({ length: 5 }, (_, col) => {
                const letter = row.guess[col] ?? "";
                const mark = row.marks?.[col] ?? "";
                return (
                  <span key={col} className={`wordle-tile ${mark}`} data-testid={`wordle-${rowIndex}-${col}`} data-mark={mark}>
                    {letter}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <div className="wordle-keys">
          {ROWS.map((row) => (
            <div key={row} className="wordle-key-row">
              {row === "zxcvbnm" && (
                <button type="button" data-testid="wordle-enter" onClick={() => play({ type: "submit" })}>
                  {t("wordle.enter")}
                </button>
              )}
              {row.split("").map((letter) => (
                <button
                  key={letter}
                  type="button"
                  className={`wordle-key ${keyboardMark(session.state, letter)}`}
                  data-testid={`key-${letter}`}
                  onClick={() => play({ type: "type", letter })}
                >
                  {letter}
                </button>
              ))}
              {row === "zxcvbnm" && (
                <button type="button" data-testid="wordle-backspace" onClick={() => play({ type: "backspace" })}>
                  {t("wordle.delete")}
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="puzzle-bar">
          <button type="button" data-testid="wordle-daily" onClick={() => session.restart(freshDaily())}>
            {t("wordle.daily")}
          </button>
          <button
            type="button"
            data-testid="wordle-practice"
            onClick={() => session.restart(engine.initialize({ mode: "practice", seed: 1, date: localDate() }))}
          >
            {t("wordle.practice")}
          </button>
          <button
            type="button"
            data-testid="wordle-next"
            onClick={() => session.restart(engine.initialize({ mode: "practice", seed: (Date.now() % 997) + 1, date: localDate() }))}
          >
            {t("wordle.next")}
          </button>
        </div>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          {t("wordle.stats", { wins: stats.wins, plays: stats.plays, streak: stats.currentStreak ?? 0, best: stats.bestStreak ?? 0 })}
        </p>
      </div>
    </section>
  );
}
