import type { ReactNode } from "react";
import type { GameId } from "../../core/game/types";
import type { PluginManifest } from "../../core/plugin/manifest";
import type { GameMode } from "./GameModeSelector";

interface GameHomeProps {
  /** 來自插件 manifest：卡片不需要先載入引擎 */
  readonly games: readonly PluginManifest[];
  /** 上次玩的棋種（localStorage 不可用時為 null） */
  readonly lastGameId: GameId | null;
  /**
   * 該棋種是否真的有可續的局（自動存檔存在且走過至少一步）。
   * 只有「上次的棋種」且「真的可續」才顯示「繼續」按鈕——
   * 只看 lastGameId 會讓按鈕成為空頭支票（點進去是全新棋局）。
   */
  readonly canResume: (id: GameId) => boolean;
  /**
   * mode 選填：兩個入口按鈕各自帶 "pvp" / "pve"；「繼續上次」不帶（續局用存檔裡的設定）。
   * 注意 mode 只是沒有存檔時的預設——該棋種若有存檔，存檔的 mode 優先。
   */
  readonly onSelectGame: (id: GameId, mode?: GameMode) => void;
  /**
   * 放棄該棋種的存檔、開一局新的。只有「有可續的局」的卡片才會出現這個按鈕。
   * 沒傳就不顯示（卡片仍會標示「繼續」）。
   */
  readonly onNewGame: (id: GameId, mode?: GameMode) => void;
}

/**
 * 純 CSS 縮圖：不引入任何圖片 / SVG 檔。
 * 未知棋種會落到 fallback 的通用格線縮圖，不影響卡片本身。
 */
function Thumbnail({ gameId }: { readonly gameId: GameId }): ReactNode {
  if (gameId === "xiangqi") {
    return (
      <span className="card-thumb thumb-xiangqi" aria-hidden="true">
        <span className="thumb-palace thumb-palace-top" />
        <span className="thumb-palace thumb-palace-bottom" />
        <span className="thumb-river">楚河　漢界</span>
      </span>
    );
  }
  if (gameId === "gomoku") {
    return (
      <span className="card-thumb thumb-gomoku" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`thumb-star thumb-star-${i}`} />
        ))}
      </span>
    );
  }
  if (gameId === "reversi") {
    return (
      <span className="card-thumb thumb-reversi" aria-hidden="true">
        <span className="thumb-disc white" />
        <span className="thumb-disc black" />
        <span className="thumb-disc black" />
        <span className="thumb-disc white" />
      </span>
    );
  }
  if (gameId === "connect4") {
    return (
      <span className="card-thumb thumb-connect4" aria-hidden="true">
        <span className="thumb-c4 red" />
        <span className="thumb-c4 black" />
        <span className="thumb-c4 red" />
        <span className="thumb-c4 black" />
      </span>
    );
  }
  if (gameId === "chinese-checkers") {
    return (
      <span className="card-thumb thumb-checkers" aria-hidden="true">
        <span className="thumb-marble red" />
        <span className="thumb-marble black" />
      </span>
    );
  }
  if (gameId === "jungle") {
    return (
      <span className="card-thumb thumb-jungle" aria-hidden="true">
        <span className="thumb-den" />
        <span className="thumb-river-block" />
      </span>
    );
  }
  if (gameId === "2048") {
    return (
      <span className="card-thumb thumb-2048" aria-hidden="true">
        <span>2048</span>
      </span>
    );
  }
  if (gameId === "minesweeper") {
    return (
      <span className="card-thumb thumb-mines" aria-hidden="true">
        <span className="thumb-flag" />
        <span className="thumb-mine" />
      </span>
    );
  }
  if (gameId === "sudoku") {
    return <span className="card-thumb thumb-sudoku" aria-hidden="true" />;
  }
  if (gameId === "memory") {
    return (
      <span className="card-thumb thumb-memory" aria-hidden="true">
        <span>梅</span>
        <span>梅</span>
      </span>
    );
  }
  if (gameId === "wordle") {
    return (
      <span className="card-thumb thumb-wordle" aria-hidden="true">
        <span className="ok" />
        <span className="maybe" />
        <span className="no" />
      </span>
    );
  }
  if (gameId === "tetris") {
    return (
      <span className="card-thumb thumb-tetris" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
    );
  }
  if (gameId === "snake") {
    return <span className="card-thumb thumb-snake" aria-hidden="true" />;
  }
  if (gameId === "breakout") {
    return (
      <span className="card-thumb thumb-breakout" aria-hidden="true">
        <span />
        <span />
      </span>
    );
  }
  if (gameId === "pong") {
    return (
      <span className="card-thumb thumb-pong" aria-hidden="true">
        <span />
        <span />
      </span>
    );
  }
  if (gameId === "banqi") {
    return (
      <span className="card-thumb thumb-banqi" aria-hidden="true">
        {Array.from({ length: 32 }, (_, i) => (
          <span key={i} className="thumb-back" />
        ))}
      </span>
    );
  }
  return <span className="card-thumb thumb-generic" aria-hidden="true" />;
}

export function GameHome({ games, lastGameId, canResume, onSelectGame, onNewGame }: GameHomeProps) {
  const found = lastGameId
    ? games.find((g) => g.id === lastGameId) ?? null
    : null;
  const lastGame = found && canResume(found.id) ? found : null;

  return (
    <section className="game-home" data-testid="game-home">
      {lastGame && (
        <button
          type="button"
          className="resume-bar"
          data-testid="resume-last-game"
          onClick={() => onSelectGame(lastGame.id)}
        >
          <span className="resume-mark" aria-hidden="true">
            ▶
          </span>
          繼續上次的{lastGame.name} <span className="resume-en">/ Resume {lastGame.latinName ?? lastGame.name}</span>
        </button>
      )}

      <p className="home-lede">
        <span>棋類、謎題、休閒、街機。選一種開始，或接續上一局。</span>
        <span className="home-lede-en">
          Board games, puzzles, casual games, and arcade games. Choose one, or resume the last one.
        </span>
      </p>

      <ul className="game-card-grid">
        {games.map((game) => {
          // 每張卡各自判斷：點下去會不會續上舊局，要在卡片上講清楚，
          // 不能只有「上次的棋種」才有提示、其他棋種卻無聲續上舊局。
          const resumable = canResume(game.id);
          return (
          <li key={game.id} className={resumable ? "has-resume" : undefined}>
            <article
              className={`game-card accent-${game.accent ?? "ink"}`}
              data-testid={`game-card-${game.id}`}
            >
              <Thumbnail gameId={game.id} />
              {game.latinName && (
                <span className="latin-name">{game.latinName}</span>
              )}
              <span className="card-name">{game.name}</span>
              {game.description && (
                <div className="card-desc">
                  <p className="card-desc-zh">{game.description}</p>
                  {game.descriptionEn && (
                    <p className="card-desc-en">{game.descriptionEn}</p>
                  )}
                </div>
              )}
              <div className="card-foot">
                {game.boardSize && (
                  <span className="card-size">{game.boardSize}</span>
                )}
              </div>
              {resumable && (
                <button
                  type="button"
                  className="card-resume"
                  data-testid={`resume-game-${game.id}`}
                  aria-label={`繼續未完成的${game.name} Resume`}
                  onClick={() => onSelectGame(game.id)}
                >
                  ▶ 繼續未完成的棋局 Resume
                </button>
              )}
              {game.runtime === "puzzle" ? (
                <div
                  className={`card-modes${game.capabilities.includes("localMultiplayer") ? "" : " single"}`}
                  role="group"
                  aria-label={resumable ? `${game.name}：開新局` : `${game.name}：開始`}
                >
                  <button
                    type="button"
                    className="mode-entry"
                    data-testid={`play-solo-${game.id}`}
                    aria-label={`開始 ${game.name} Play`}
                    onClick={() => onNewGame(game.id)}
                  >
                    <span className="mode-entry-zh">{game.id === "wordle" ? "今日挑戰" : game.id === "memory" ? "單人" : "開始"}</span>
                    <span className="mode-entry-en">{game.id === "wordle" ? "Today" : game.id === "memory" ? "Solo" : "Play"}</span>
                  </button>
                  {game.capabilities.includes("localMultiplayer") && (
                    <button
                      type="button"
                      className="mode-entry"
                      data-testid={`play-pvp-${game.id}`}
                      aria-label={`雙人 ${game.name} Two Players`}
                      onClick={() => onNewGame(game.id, "pvp")}
                    >
                      <span className="mode-entry-zh">雙人</span>
                      <span className="mode-entry-en">Two Players</span>
                    </button>
                  )}
                </div>
              ) : game.runtime === "realtime" ? (
                <div
                  className={`card-modes${
                    [game.capabilities.includes("singlePlayer"), game.capabilities.includes("localMultiplayer"), game.capabilities.includes("ai")].filter(Boolean).length === 1
                      ? " single"
                      : ""
                  }`}
                  role="group"
                  aria-label={resumable ? `${game.name}：開新局` : `${game.name}：開始`}
                >
                  {game.capabilities.includes("singlePlayer") && (
                    <button
                      type="button"
                      className="mode-entry"
                      data-testid={`play-solo-${game.id}`}
                      aria-label={`開始 ${game.name} Play`}
                      onClick={() => onNewGame(game.id)}
                    >
                      <span className="mode-entry-zh">開始</span>
                      <span className="mode-entry-en">Play</span>
                    </button>
                  )}
                  {game.capabilities.includes("localMultiplayer") && (
                    <button
                      type="button"
                      className="mode-entry"
                      data-testid={`play-pvp-${game.id}`}
                      aria-label={`雙人 ${game.name} Two Players`}
                      onClick={() => onNewGame(game.id, "pvp")}
                    >
                      <span className="mode-entry-zh">雙人</span>
                      <span className="mode-entry-en">Two Players</span>
                    </button>
                  )}
                  {game.capabilities.includes("ai") && (
                    <button
                      type="button"
                      className="mode-entry"
                      data-testid={`play-pve-${game.id}`}
                      aria-label={`對戰電腦 ${game.name} vs Computer`}
                      onClick={() => onNewGame(game.id, "pve")}
                    >
                      <span className="mode-entry-zh">對戰電腦</span>
                      <span className="mode-entry-en">vs Computer</span>
                    </button>
                  )}
                </div>
              ) : (
              <div className="card-modes" role="group" aria-label={resumable ? `${game.name}：開新局` : `${game.name}：選擇對手`}>
                <button
                  type="button"
                  className="mode-entry"
                  data-testid={`play-pvp-${game.id}`}
                  aria-label={`雙人對戰 ${game.name} Two Players`}
                  onClick={() => onNewGame(game.id, "pvp")}
                >
                  <span className="mode-entry-zh">👥 雙人對戰</span>
                  <span className="mode-entry-en">Two Players</span>
                </button>
                <button
                  type="button"
                  className="mode-entry"
                  data-testid={`play-pve-${game.id}`}
                  aria-label={`對戰電腦 ${game.name} vs Computer`}
                  onClick={() => onNewGame(game.id, "pve")}
                >
                  <span className="mode-entry-zh">🤖 對戰電腦</span>
                  <span className="mode-entry-en">vs Computer</span>
                </button>
              </div>
              )}
            </article>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
