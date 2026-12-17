import { useCallback, useEffect, useState } from "react";
import { peekDailyDate, peekDailySeed } from "../../core/daily/challenge";
import { readPuzzleStats, writePuzzleStats, type PuzzleRecord } from "../../core/puzzle/storage";
import {
  createMemoryEngine,
  MEMORY_SIZES,
  type MemoryMode,
  type MemorySize,
  type MemoryState,
} from "../../games/memory/engine";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = createMemoryEngine();
const SIZES: readonly MemorySize[] = ["intro", "small", "classic", "large"];
const SIZE_LABEL: Record<MemorySize, string> = { intro: "入門", small: "小", classic: "標準", large: "大" };

function started(state: MemoryState): boolean {
  return state.startedAt !== null;
}

export function MemoryBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t } = useI18n();
  const [daily] = useState(() => ({ seed: peekDailySeed("memory"), date: peekDailyDate("memory") }));
  const fresh = useCallback(
    (size: MemorySize = "classic", mode?: MemoryMode) =>
      engine.initialize({
        seed: daily.seed ?? (Date.now() >>> 0 || 1),
        size,
        mode: mode ?? (initialMode === "pvp" ? "two" : "solo"),
      }),
    [daily.seed, initialMode],
  );
  const session = usePuzzleSession({
    engine,
    createInitial: () => fresh(),
    started,
    onProgressChange,
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (session.state.mode !== "solo" || session.state.startedAt === null || session.state.finishedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session.state.finishedAt, session.state.mode, session.state.startedAt]);

  useEffect(() => {
    if (session.state.phase !== "mismatch") return;
    const timer = window.setTimeout(() => {
      const current = session.getState();
      if (current.phase !== "mismatch") return;
      session.commit(engine.input(current, { type: "resolve" }));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [session, session.state.moves, session.state.phase]);

  const flip = (index: number) => {
    const before = session.getState();
    const next = engine.input(before, { type: "flip", index });
    if (next === before) return;
    if (!engine.complete(before) && engine.complete(next)) {
      const stats = readPuzzleStats("memory");
      const timeMs = next.startedAt !== null && next.finishedAt !== null ? next.finishedAt - next.startedAt : undefined;
      const record: PuzzleRecord = {
        at: new Date().toISOString(),
        label: `${next.mode === "two" ? "雙人" : "單人"} · ${SIZE_LABEL[next.size]}`,
        won: next.mode === "solo" || next.scores[0] !== next.scores[1],
        ...(timeMs !== undefined ? { timeMs } : {}),
        score: next.moves,
        detail: next.mode === "two" ? `${next.scores[0]}:${next.scores[1]}` : `${next.moves} 步`,
      };
      const key = `${next.mode}-${next.size}`;
      const previous = stats.byDifficulty?.[key] ?? { plays: 0, wins: 1 };
      const bestTimeMs =
        next.mode === "solo" && timeMs !== undefined ? Math.min(previous.bestTimeMs ?? timeMs, timeMs) : previous.bestTimeMs;
      const bestScore =
        next.mode === "solo" ? Math.min(previous.bestScore ?? next.moves, next.moves) : previous.bestScore;
      writePuzzleStats({
        ...stats,
        plays: stats.plays + 1,
        wins: stats.wins + 1,
        records: [...(stats.records ?? []), record].slice(-8),
        byDifficulty: {
          ...stats.byDifficulty,
          [key]: {
            plays: previous.plays + 1,
            wins: previous.wins + 1,
            ...(bestTimeMs !== undefined ? { bestTimeMs } : {}),
            ...(bestScore !== undefined ? { bestScore } : {}),
          },
        },
      });
    }
    session.commit(next);
  };

  const stats = readPuzzleStats("memory");
  const soloBest = stats.byDifficulty?.[`solo-${session.state.size}`];
  const status = engine.validate(session.state).message || (session.state.mode === "two" ? "甲先翻。配對成功可以再翻一次。" : "翻開兩張一樣的牌。");

  return (
    <section className="puzzle-layout" data-testid="memory-board">
      {daily.date && <p className="daily-banner" data-testid="daily-banner">{t("daily.banner", { date: daily.date })}</p>}
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            <div className="latin-name">Memory Match</div>
            <h2>翻牌配對</h2>
          </div>
          <div className="puzzle-scores">
            <span data-testid="memory-moves">{session.state.moves} 步</span>
            {session.state.mode === "two" ? (
              <span data-testid="memory-score">
                甲 {session.state.scores[0]} · 乙 {session.state.scores[1]}
              </span>
            ) : (
              <span data-testid="memory-clock">
                {session.state.startedAt === null
                  ? "0 秒"
                  : `${Math.floor(((session.state.finishedAt ?? now) - session.state.startedAt) / 1000)} 秒`}
              </span>
            )}
          </div>
        </header>
        <p className="puzzle-status" data-testid="memory-status" role="status">
          {session.state.mode === "two" && session.state.finishedAt === null
            ? `${status} 現在是${session.state.turn === 0 ? "甲" : "乙"}。`
            : status}
        </p>
        <div className="puzzle-bar">
          <button type="button" data-testid="memory-solo" className={session.state.mode === "solo" ? "active" : undefined} onClick={() => session.restart(fresh(session.state.size, "solo"))}>
            單人
          </button>
          <button type="button" data-testid="memory-two" className={session.state.mode === "two" ? "active" : undefined} onClick={() => session.restart(fresh(session.state.size, "two"))}>
            雙人
          </button>
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className={session.state.size === size ? "active" : undefined}
              data-testid={`memory-size-${size}`}
              onClick={() => session.restart(fresh(size, session.state.mode))}
            >
              {SIZE_LABEL[size]}
            </button>
          ))}
        </div>
        <div className="memory-grid" style={{ gridTemplateColumns: `repeat(${session.state.cols}, minmax(0, 1fr))` }}>
          {session.state.cards.map((card, index) => (
            <button
              key={`${session.state.seed}-${index}`}
              type="button"
              className={`memory-card face-${card.face}`}
              data-testid={`card-${index}`}
              data-face={card.face}
              onClick={() => flip(index)}
            >
              {card.face === "down" ? "" : card.symbol}
            </button>
          ))}
        </div>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          完成 {stats.wins} 場
          {soloBest?.bestScore !== undefined ? ` · 這尺寸最少 ${soloBest.bestScore} 步` : ""}
          {stats.records?.length ? ` · 最近 ${stats.records[stats.records.length - 1]?.detail ?? ""}` : ""}
        </p>
        <p className="puzzle-note">標準是 {MEMORY_SIZES.classic.pairs} 對。入門只有兩對，方便試玩。</p>
      </div>
    </section>
  );
}
