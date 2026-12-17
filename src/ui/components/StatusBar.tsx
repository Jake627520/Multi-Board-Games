import type { Player } from "../../core/game/types";
import { useI18n } from "../../i18n";
import { presentPhrase } from "../../i18n/present";

interface StatusBarProps {
  readonly currentPlayer: Player;
  readonly isGameOver: boolean;
  readonly winner: Player | null;
  readonly isDraw?: boolean;
  readonly inCheck?: boolean;
  readonly error?: string;
  readonly isAiThinking?: boolean;
  /** 復盤中：悔棋與重新開始都會毀掉實際對局（或靜默無效），一律停用並說明原因 */
  readonly isReplayMode?: boolean;
  readonly onUndo: () => void;
  readonly onReset: () => void;
  readonly formatPlayer?: (player: Player) => string;
}

const defaultFormatPlayer = (p: Player) => {
  if (p === "red") return "紅方";
  if (p === "black") return "黑方";
  if (p === "white") return "白方";
  return p;
};

export function StatusBar({
  currentPlayer,
  isGameOver,
  winner,
  isDraw,
  inCheck,
  error,
  isAiThinking,
  isReplayMode = false,
  onUndo,
  onReset,
  formatPlayer = defaultFormatPlayer,
}: StatusBarProps) {
  const { t, locale } = useI18n();
  const namePlayer = formatPlayer === defaultFormatPlayer
    ? (player: Player) => {
        if (player === "red") return t("player.red");
        if (player === "black") return t("player.black");
        if (player === "white") return t("player.white");
        return player;
      }
    : formatPlayer;
  return (
    <div className="status-bar-container">
      <div className="status-row" role="status" aria-live="polite">
        {!isGameOver && (
          <span>
            {t("status.turn")}<strong>{namePlayer(currentPlayer)}</strong>
            {isAiThinking && <span className="ai-thinking">{t("status.thinking")}</span>}
          </span>
        )}
        {inCheck && !isGameOver && <span className="check">{t("status.check")}</span>}
        {isGameOver && winner && (
          <span className="gameover winner">
            {t("status.win", { player: namePlayer(winner) })}
          </span>
        )}
        {isGameOver && isDraw && (
          <span className="gameover draw">{t("status.draw")}</span>
        )}
      </div>

      <div className="actions">
        <button
          onClick={onUndo}
          disabled={isAiThinking || isReplayMode}
          aria-label={t("status.undo")}
          title={isReplayMode ? t("status.undoReplay") : undefined}
        >
          {t("status.undo")}
        </button>
        <button
          onClick={onReset}
          disabled={isAiThinking || isReplayMode}
          aria-label={t("status.reset")}
          title={isReplayMode ? t("status.resetReplay") : undefined}
        >
          {t("status.reset")}
        </button>
      </div>

      {isReplayMode && (
        <div className="muted" data-testid="replay-actions-hint">
          {t("status.replayHint")}
        </div>
      )}

      {error && (
        <div className="error" role="alert" aria-live="assertive">
          {presentPhrase(locale, error)}
        </div>
      )}
    </div>
  );
}
