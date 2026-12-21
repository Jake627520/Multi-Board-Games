import { useEffect, useMemo, useState } from "react";
import type { Player } from "../../core/game/types";
import { createGoAiLevel1, createGoAiLevel2 } from "../../games/go/ai";
import { createGoEngine } from "../../games/go/engine";
import { toGoNotation } from "../../games/go/notation";
import type { GoMove, GoState } from "../../games/go/types";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { confirmDiscardGame } from "../confirm-discard";
import { useGameSession } from "../hooks/useGameSession";
import { goMoveCells } from "../move-cells";
import { loadSavedUi } from "../saved-ui";
import type { AiLevel } from "./AiLevelSelector";
import { BoardSidePanel } from "./BoardSidePanel";
import type { GameMode } from "./GameModeSelector";
import { StatusBar } from "./StatusBar";

const STARS = new Set(["2,2", "2,6", "4,4", "6,2", "6,6"]);

export function GoBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t } = useI18n();
  const players = useMemo(
    () => [
      { id: "black" as const, label: t("go.black") },
      { id: "white" as const, label: t("go.white") },
    ],
    [t],
  );
  const [saved] = useState(() => loadSavedUi("go", ["black", "white"]));
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "black");
  const engine = useMemo(() => createGoEngine(), []);
  const aiPlayer = useMemo(() => (aiLevel === "l2" ? createGoAiLevel2() : createGoAiLevel1()), [aiLevel]);
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "black" ? "white" : "black") : undefined;
  const session = useGameSession<GoState, GoMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move) => toGoNotation(move),
    moveCells: goMoveCells,
    autosave: true,
    autosaveUi: { mode, humanPlayer, aiLevel },
  });
  const { viewState, currentPlayer, isGameOver, winner, error, isAiThinking, legalMoves, move, undo, reset, isReplayMode, inProgress } = session;
  const canAct = !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);

  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  function handleReset() {
    if (isReplayMode || !confirmDiscardGame(inProgress, t("confirm.restart"))) return;
    reset();
  }

  return (
    <section className="game-layout">
      <div className="board-panel">
        <StatusBar
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          winner={winner}
          isDraw={false}
          error={error}
          isAiThinking={isAiThinking}
          onUndo={undo}
          onReset={handleReset}
          isReplayMode={isReplayMode}
          formatPlayer={(player) => (player === "black" ? t("go.black") : t("go.white"))}
        />
        {viewState.score && (
          <p className="go-score" data-testid="go-score">
            {t("go.score", { black: viewState.score.black, white: viewState.score.white, komi: viewState.score.komi })}
          </p>
        )}
        <div className="go-board" data-testid="go-board" role="grid" aria-label={t("go.boardAria")}>
          {viewState.board.map((row, r) =>
            row.map((cell, c) => {
              const playable = legalMoves.some((candidate) => candidate.type === "play" && candidate.row === r && candidate.col === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`go-cell${STARS.has(`${r},${c}`) ? " star" : ""}`}
                  disabled={!canAct || !playable}
                  onClick={() => move({ type: "play", row: r, col: c })}
                  aria-label={`${c},${r}${cell ? ` ${cell}` : ""}`}
                >
                  {cell && <span className={`stone ${cell}`} />}
                </button>
              );
            }),
          )}
        </div>
        <div className="actions">
          <button type="button" data-testid="go-pass" disabled={!canAct} onClick={() => move({ type: "pass" })}>
            {t("go.pass")}
          </button>
        </div>
      </div>
      <BoardSidePanel
        session={session}
        gameId="go"
        latinName={engine.latinName}
        name={engine.name}
        badge="9 × 9"
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={players}
        onModeChange={(next) => {
          if (next === mode || !confirmDiscardGame(inProgress, t("confirm.mode"))) return;
          setMode(next);
          reset();
        }}
        onHumanPlayerChange={(player) => {
          if (player === humanPlayer || !confirmDiscardGame(inProgress, t("confirm.side"))) return;
          setHumanPlayer(player);
          reset();
        }}
        aiLevel={aiLevel}
        aiLevelLabels={{ heading: t("ai.heading"), l1: "Level 1", l2: "Level 2" }}
        onAiLevelChange={setAiLevel}
        formatPlayer={(player) => (player === "black" ? t("go.black") : t("go.white"))}
        disabled={isAiThinking}
      />
    </section>
  );
}
