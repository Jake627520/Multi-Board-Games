import { useCallback, useMemo, useRef, useState, type ComponentType } from "react";
import type { BoardProps } from "./ui/board-props";
import { createPluginRegistry } from "./games/plugins";
import type { PluginRegistry } from "./core/plugin/registry";
import { GameSwitcher } from "./ui/components/GameSwitcher";
import { GameHome } from "./ui/components/GameHome";
import { readLastGame, writeLastGame } from "./ui/last-game";
import { clearAutosave, hasAutosave } from "./core/persistence/autosave";
import { clearPuzzleSave, hasPuzzleProgress } from "./core/puzzle/storage";
import { clearArcadeSave, hasArcadeProgress } from "./core/realtime/storage";
import { GameErrorBoundary } from "./ui/components/GameErrorBoundary";
import type { GameId } from "./core/game/types";
import type { GameMode } from "./ui/components/GameModeSelector";
import { loadPlayableGame } from "./ui/load-playable-game";
import { SoundControls } from "./ui/sound/SoundControls";
import { gameName, I18nProvider, LOCALE_NATIVE_NAME, LOCALES, useI18n, type Locale } from "./i18n";
import { TutorialDialog } from "./ui/components/TutorialDialog";
import { armDaily, clearDaily } from "./core/daily/challenge";

export interface AppProps {
  /** 測試可注入失敗的插件。正式進入點不傳，使用目前註冊的棋。 */
  readonly pluginRegistry?: PluginRegistry;
}

type GamePhase =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly Board: ComponentType<BoardProps> }
  | { readonly status: "failed"; readonly message: string };

function AppShell({ pluginRegistry }: AppProps) {
  const { t, locale, setLocale } = useI18n();
  const [tutorialId, setTutorialId] = useState<GameId | null>(null);
  const registry = useMemo(() => pluginRegistry ?? createPluginRegistry(), [pluginRegistry]);
  const games = useMemo(() => registry.listManifests(), [registry]);
  const [gameId, setGameId] = useState<GameId | null>(null);
  // 首頁選的對手。只是「沒有存檔時的預設」，棋盤端的優先序是 saved.mode ?? initialMode。
  const [initialMode, setInitialMode] = useState<GameMode | undefined>(undefined);
  const [lastGameId, setLastGameId] = useState<GameId | null>(() => readLastGame());
  const [phase, setPhase] = useState<GamePhase>({ status: "idle" });

  // 用 ref 而非 state：只在切換當下讀取，不需要為此重新渲染 App
  const inProgressRef = useRef(false);
  const loadRequestRef = useRef(0);
  const handleProgressChange = useCallback((inProgress: boolean) => {
    inProgressRef.current = inProgress;
  }, []);

  /**
   * 離開前的確認。有了自動存檔之後，離開通常不會失去任何東西，所以只在
   * 「真的會丟局」時才問——也就是自動存檔不可用的時候（localStorage 被
   * 停用、配額滿、寫入失敗）。先前無條件警告「會放棄目前棋局」，在棋局
   * 其實已經保存的情況下是不實的，而不實的警告會訓練使用者忽略它。
   */
  const confirmLeave = useCallback(
    (message: string) => {
      if (!inProgressRef.current) return true;
      if (gameId !== null && (hasAutosave(gameId) || hasPuzzleProgress(gameId) || hasArcadeProgress(gameId))) return true;
      return window.confirm(message);
    },
    [gameId],
  );

  const beginLoad = useCallback(
    (id: GameId) => {
      const request = ++loadRequestRef.current;
      setPhase({ status: "loading" });
      // 載入失敗只停在這一款。同一個執行緒上的隔離，不是沙箱。
      void loadPlayableGame(id, registry).then(
        (result) => {
          if (request !== loadRequestRef.current) return;
          if (!result.ok) {
            setPhase({ status: "failed", message: result.error.message });
            return;
          }
          setPhase({ status: "ready", Board: result.Board });
        },
        (error: unknown) => {
          if (request !== loadRequestRef.current) return;
          const message = error instanceof Error ? error.message : "Unknown plugin load error";
          setPhase({ status: "failed", message });
        },
      );
    },
    [registry],
  );

  const enterGame = useCallback(
    (id: GameId, mode?: GameMode) => {
      inProgressRef.current = false;
      // 沒帶 mode（繼續上次 / 遊戲切換器 / 開新局）一律清掉，避免上一次首頁選的對手漏到別的棋種
      setInitialMode(mode);
      writeLastGame(id);
      setLastGameId(id);
      setGameId(id);
      beginLoad(id);
    },
    [beginLoad],
  );

  /**
   * 以指定對手「開新局」：丟掉該棋種的自動存檔再進入。會毀掉一局，所以有存檔時
   * 先確認（與「重新開始」同標準）。續局走 enterGame（不帶 mode、不清存檔）。
   */
  const startNewGame = useCallback(
    (id: GameId, mode?: GameMode, options?: { readonly daily?: boolean }) => {
      if (
        (hasAutosave(id) || hasPuzzleProgress(id) || hasArcadeProgress(id)) &&
        !window.confirm(t("app.confirmNew"))
      ) {
        return;
      }
      clearAutosave(id);
      clearPuzzleSave(id);
      clearArcadeSave(id);
      if (options?.daily) armDaily(id);
      else clearDaily();
      enterGame(id, mode);
    },
    [enterGame, t],
  );

  const switchGame = useCallback(
    (id: GameId) => {
      if (id === gameId) return;
      if (!confirmLeave(t("app.confirmSwitch"))) {
        return;
      }
      enterGame(id);
    },
    [confirmLeave, enterGame, gameId, t],
  );

  const goHome = useCallback(() => {
    if (!confirmLeave(t("app.confirmHome"))) {
      return;
    }
    loadRequestRef.current += 1;
    inProgressRef.current = false;
    setPhase({ status: "idle" });
    setGameId(null);
  }, [confirmLeave, t]);

  const manifest = gameId === null ? undefined : registry.getManifest(gameId);
  const currentGameName =
    gameId === null ? "" : gameName(gameId, locale, manifest ?? undefined);
  const ReadyBoard = phase.status === "ready" ? phase.Board : null;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <div className="eyebrow">MULTI BOARD GAMES PLATFORM</div>
          <h1>{t("app.title")}</h1>
        </div>
        <div className="topbar-nav">
          <label className="language-switch">
            <span className="visually-hidden">{t("app.language")}</span>
            <select
              data-testid="language-switch"
              value={locale}
              aria-label={t("app.language")}
              onChange={(event) => setLocale(event.target.value as Locale)}
            >
              {LOCALES.map((id) => (
                <option key={id} value={id}>
                  {LOCALE_NATIVE_NAME[id]}
                </option>
              ))}
            </select>
          </label>
          <SoundControls />
          {gameId !== null && (
            <>
              <button type="button" className="home-link" data-testid="open-tutorial" onClick={() => setTutorialId(gameId)}>
                {t("home.rules")}
              </button>
              <button
                type="button"
                className="home-link"
                data-testid="back-to-home"
                onClick={goHome}
              >
                {t("app.home")}
              </button>
              <GameSwitcher
                currentGameId={gameId}
                availableGames={games}
                onSelectGame={switchGame}
              />
            </>
          )}
        </div>
      </header>

      {gameId === null ? (
        <GameHome
          games={games}
          lastGameId={lastGameId}
          canResume={(id) => hasAutosave(id) || hasPuzzleProgress(id) || hasArcadeProgress(id)}
          onSelectGame={enterGame}
          onNewGame={startNewGame}
          onDaily={(id) => startNewGame(id, undefined, { daily: true })}
          onTutorial={setTutorialId}
        />
      ) : ReadyBoard ? (
        <GameErrorBoundary
          key={gameId}
          gameId={gameId}
          onError={() => {
            // 棋盤已崩潰、自動存檔已清：離開時不該再為這局問「無法自動保存」
            inProgressRef.current = false;
          }}
          onGoHome={goHome}
        >
          <ReadyBoard onProgressChange={handleProgressChange} initialMode={initialMode} />
        </GameErrorBoundary>
      ) : phase.status === "failed" ? (
        <section className="placeholder" role="alert" data-testid="plugin-load-error">
          <h2>{t("load.failed", { name: currentGameName })}</h2>
          <p>{t("load.body")}</p>
          <p data-testid="plugin-load-error-message">{phase.message}</p>
          <div className="actions">
            <button type="button" onClick={() => beginLoad(gameId)} data-testid="plugin-load-retry">
              {t("load.retry")}
            </button>
            <button type="button" onClick={goHome} data-testid="plugin-load-home">
              {t("load.home")}
            </button>
          </div>
        </section>
      ) : (
        <section className="placeholder" data-testid="plugin-loading" aria-busy="true">
          <h2>{t("load.loading", { name: currentGameName })}</h2>
          <p>{t("load.ready")}</p>
        </section>
      )}
      {tutorialId && <TutorialDialog gameId={tutorialId} onClose={() => setTutorialId(null)} />}
    </main>
  );
}

export default function App(props: AppProps) {
  return (
    <I18nProvider>
      <AppShell {...props} />
    </I18nProvider>
  );
}
