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
import { useI18n, type MessageKey } from "../../i18n";
import { presentPhrase } from "../../i18n/present";
import type { BoardProps } from "../board-props";
import { usePuzzleSession } from "./usePuzzleSession";

const engine = createMemoryEngine();
const SIZES: readonly MemorySize[] = ["intro", "small", "classic", "large"];
const SIZE_LABEL: Record<MemorySize, string> = { intro: "入門", small: "小", classic: "標準", large: "大" };
const SIZE_KEY = { intro: "memory.intro", small: "memory.small", classic: "memory.classic", large: "memory.large" } as const;
const PLANT_KEY: Record<string, MessageKey> = {
  梅: "memory.plant.梅",
  蘭: "memory.plant.蘭",
  竹: "memory.plant.竹",
  菊: "memory.plant.菊",
  松: "memory.plant.松",
  柏: "memory.plant.柏",
  楓: "memory.plant.楓",
  荷: "memory.plant.荷",
  桃: "memory.plant.桃",
  李: "memory.plant.李",
  杏: "memory.plant.杏",
  梨: "memory.plant.梨",
  柳: "memory.plant.柳",
  槐: "memory.plant.槐",
  桐: "memory.plant.桐",
  杉: "memory.plant.杉",
  榕: "memory.plant.榕",
  桂: "memory.plant.桂",
};

function started(state: MemoryState): boolean {
  return state.startedAt !== null;
}

export function MemoryBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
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
  const validated = engine.validate(session.state).message;
  const base = validated
    ? presentPhrase(locale, validated)
    : session.state.mode === "two"
      ? t("memory.twoHelp")
      : t("memory.soloHelp");
  const status =
    session.state.mode === "two" && session.state.finishedAt === null
      ? t("memory.now", { status: base, player: session.state.turn === 0 ? t("memory.playerA") : t("memory.playerB") })
      : base;

  return (
    <section className="puzzle-layout" data-testid="memory-board">
      {daily.date && <p className="daily-banner" data-testid="daily-banner">{t("daily.banner", { date: daily.date })}</p>}
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            {locale === "zh-Hant" && <div className="latin-name">Memory Match</div>}
            <h2>{t("memory.title")}</h2>
          </div>
          <div className="puzzle-scores">
            <span data-testid="memory-moves">{t("memory.moves", { n: session.state.moves })}</span>
            {session.state.mode === "two" ? (
              <span data-testid="memory-score">
                {t("memory.score", { a: session.state.scores[0], b: session.state.scores[1] })}
              </span>
            ) : (
              <span data-testid="memory-clock">
                {session.state.startedAt === null
                  ? t("memory.zero")
                  : t("mine.seconds", { n: Math.floor(((session.state.finishedAt ?? now) - session.state.startedAt) / 1000) })}
              </span>
            )}
          </div>
        </header>
        <p className="puzzle-status" data-testid="memory-status" role="status">
          {status}
        </p>
        <div className="puzzle-bar">
          <button type="button" data-testid="memory-solo" className={session.state.mode === "solo" ? "active" : undefined} onClick={() => session.restart(fresh(session.state.size, "solo"))}>
            {t("memory.solo")}
          </button>
          <button type="button" data-testid="memory-two" className={session.state.mode === "two" ? "active" : undefined} onClick={() => session.restart(fresh(session.state.size, "two"))}>
            {t("memory.two")}
          </button>
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className={session.state.size === size ? "active" : undefined}
              data-testid={`memory-size-${size}`}
              onClick={() => session.restart(fresh(size, session.state.mode))}
            >
              {t(SIZE_KEY[size])}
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
              aria-label={
                locale === "en"
                  ? card.face === "down"
                    ? t("memory.faceDown")
                    : t(PLANT_KEY[card.symbol] ?? "memory.faceDown")
                  : undefined
              }
              onClick={() => flip(index)}
            >
              {card.face === "down" ? "" : <span data-piece-glyph="">{card.symbol}</span>}
            </button>
          ))}
        </div>
        <p className="puzzle-stats" data-testid="puzzle-stats">
          {t("memory.stats", { wins: stats.wins })}
          {soloBest?.bestScore !== undefined ? t("memory.best", { n: soloBest.bestScore }) : ""}
          {stats.records?.length ? t("memory.recent", { detail: presentPhrase(locale, stats.records[stats.records.length - 1]?.detail ?? "") }) : ""}
        </p>
        <p className="puzzle-note">{t("memory.note", { pairs: MEMORY_SIZES.classic.pairs })}</p>
      </div>
    </section>
  );
}
