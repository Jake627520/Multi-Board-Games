import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { CELLS } from "../../games/chinese-checkers/board";
import { createChineseCheckersEngine } from "../../games/chinese-checkers/engine";
import { createChineseCheckersAiLevel1, createChineseCheckersAiLevel2 } from "../../games/chinese-checkers/ai";
import { toCheckersNotation } from "../../games/chinese-checkers/notation";
import type { CheckersMove, CheckersPlayer, CheckersState } from "../../games/chinese-checkers/types";
import type { Player } from "../../core/game/types";
import { useGameSession } from "../hooks/useGameSession";
import { useCoarsePointer } from "../hooks/useCoarsePointer";
import { useTapConfirmPlacement } from "../hooks/useTapConfirmPlacement";
import { StatusBar } from "./StatusBar";
import { TapConfirmBar } from "./TapConfirmBar";
import { type GameMode } from "./GameModeSelector";
import { BoardSidePanel } from "./BoardSidePanel";
import type { AiLevel } from "./AiLevelSelector";
import type { BoardProps } from "../board-props";
import { useI18n } from "../../i18n";
import { confirmDiscardGame } from "../confirm-discard";
import { loadSavedUi } from "../saved-ui";
import { chineseCheckersMoveCells } from "../move-cells";

export function ChineseCheckersBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const availablePlayers = [
    { id: "red" as const, label: t("side.redStoneFirst") },
    { id: "black" as const, label: t("side.blackStoneSecond") },
  ];
  const [saved] = useState(() =>
    loadSavedUi(
      "chinese-checkers",
      ["red", "black"],
    ),
  );
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "red");
  const [selected, setSelected] = useState<number | null>(null);

  const engine = useMemo(() => createChineseCheckersEngine(), []);
  const aiPlayer = useMemo(
    () => (aiLevel === "l2" ? createChineseCheckersAiLevel2() : createChineseCheckersAiLevel1()),
    [aiLevel],
  );
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "red" ? "black" : "red") : undefined;

  const session = useGameSession<CheckersState, CheckersMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move) => toCheckersNotation(move),
    moveCells: chineseCheckersMoveCells,
    autosave: true,
    autosaveUi: { mode, humanPlayer, aiLevel },
  });

  const {
    viewState,
    currentPlayer,
    isGameOver,
    winner,
    isDraw,
    error,
    isAiThinking,
    legalMoves,
    move,
    undo,
    reset,
    isReplayMode,
    inProgress,
    lastMoveCells,
  } = session;

  const destinations = useMemo(() => {
    const byHole = new Map<number, CheckersMove>();
    if (selected === null) return byHole;
    for (const candidate of legalMoves) {
      if (candidate.from === selected) byHole.set(candidate.to, candidate);
    }
    return byHole;
  }, [legalMoves, selected]);

  const isTouch = useCoarsePointer();
  const canAct = () =>
    !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);
  const tapConfirm = useTapConfirmPlacement<CheckersMove>({
    enabled: isTouch,
    onCommit: (chosen) => {
      setSelected(null);
      move(chosen);
    },
    canAct,
  });

  // Layout, not a passive effect: a click can land in the same turn the board
  // appears, and a deferred mount effect would clear that selection before the
  // destination click.
  useLayoutEffect(() => {
    setSelected(null);
    tapConfirm.cancelPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplayMode, viewState.moveNumber]);

  function handleHoleClick(id: number) {
    if (!canAct()) return;
    const occupant = viewState.holes[id];
    if (occupant === currentPlayer) {
      tapConfirm.cancelPending();
      setSelected(selected === id ? null : id);
      return;
    }
    const chosen = destinations.get(id);
    if (!chosen) return;
    tapConfirm.selectCell(chosen);
  }

  function handleReset() {
    if (isReplayMode) return;
    if (!confirmDiscardGame(inProgress, "重新開始")) return;
    tapConfirm.cancelPending();
    setSelected(null);
    reset();
  }

  function handleUndo() {
    tapConfirm.cancelPending();
    setSelected(null);
    undo();
  }

  function handleModeChange(newMode: GameMode) {
    if (newMode === mode) return;
    if (!confirmDiscardGame(inProgress, "切換對戰模式")) return;
    tapConfirm.cancelPending();
    setSelected(null);
    setMode(newMode);
    reset();
  }

  function handleHumanPlayerChange(player: Player) {
    if (player === humanPlayer) return;
    if (!confirmDiscardGame(inProgress, "更換執方")) return;
    tapConfirm.cancelPending();
    setSelected(null);
    setHumanPlayer(player);
    reset();
  }

  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  const formatPlayer = (player: string) => (player === "red" ? t("fp.redPiece") : t("fp.blackPiece"));

  return (
    <section className="game-layout">
      <div className="board-panel">
        <StatusBar
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          winner={winner}
          isDraw={isDraw}
          error={error}
          isAiThinking={isAiThinking}
          onUndo={handleUndo}
          onReset={handleReset}
          isReplayMode={isReplayMode}
          formatPlayer={formatPlayer}
        />

        <div className="star-board" data-testid="chinese-checkers-board" role="grid" aria-label={t("cc.boardAria")}>
          {CELLS.map((cell) => {
            const occupant = viewState.holes[cell.id] as CheckersPlayer | null;
            const legal = destinations.has(cell.id);
            const isLastMove = lastMoveCells.has(`${cell.row},${cell.col}`);
            const isSelected = selected === cell.id;
            const pending = tapConfirm.pending;
            const isPreview = pending !== null && pending.to === cell.id;
            const own = occupant === currentPlayer && canAct();
            return (
              <button
                key={cell.id}
                type="button"
                className={`star-hole${legal ? " legal" : ""}${isSelected ? " selected" : ""}${isLastMove ? " last-move" : ""}`}
                style={{ left: `${((cell.x + 14) / 28) * 100}%`, top: `${((cell.y + 1) / 18) * 100}%` }}
                onClick={() => handleHoleClick(cell.id)}
                disabled={!own && !legal}
                aria-label={`${cell.row}-${cell.col}${occupant ? ` ${occupant}` : legal ? ` ${t("cell.step")}` : ""}`}
              >
                {occupant && <span className={`stone ${occupant}`} />}
                {!occupant && isPreview && <span className={`stone ${currentPlayer} preview`} />}
              </button>
            );
          })}
        </div>

        {tapConfirm.pending && (
          <TapConfirmBar
            label={`${formatPlayer(currentPlayer)} → ${toCheckersNotation(tapConfirm.pending)}`}
            onConfirm={tapConfirm.confirmPending}
            onCancel={tapConfirm.cancelPending}
          />
        )}
      </div>

      <BoardSidePanel
        session={session}
        gameId="chinese-checkers"
        latinName={engine.latinName}
        name={engine.name}
        badge={t("badge.checkers")}
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={availablePlayers}
        onModeChange={handleModeChange}
        onHumanPlayerChange={handleHumanPlayerChange}
        aiLevel={aiLevel}
        onAiLevelChange={setAiLevel}
        formatPlayer={formatPlayer}
        disabled={isAiThinking}
      >
        {locale !== "zh-Hant" ? (
          <>
            <div className="muted"><p>{t("cc.rules")}</p></div>
            <div className="legend">
              <div>{t("cc.legendRed")}</div>
              <div>{t("cc.legendBlack")}</div>
              <div>{t("cc.legendWin")}</div>
            </div>
          </>
        ) : (
        <>
        <div className="muted">
          <p>
            <strong>跳棋 Chinese Checkers</strong>：
            <br />
            兩人各坐星盤對角，紅方在下、先行。可以走到相鄰的空洞，或跳過緊鄰的一子（不論誰的）落到後面的空洞，跳可以轉彎、也可以中途停下。先把十子走滿對面那個角的人勝。子進了目標角仍可再走出來。
            <span className="en-rule">
              Two players, opposite corners, red at the bottom moves first. Step to an adjacent hole or chain jumps over one adjacent piece. Fill the opposite corner to win. Pieces may leave the goal.
            </span>
          </p>
        </div>
        <div className="legend">
          <div>🔴 紅子 (Red)：下角出發 (Bottom)</div>
          <div>⚫ 黑子 (Black)：上角出發 (Top)</div>
          <div>🏆 走滿對面十洞者勝 (Fill the far corner)</div>
        </div>
        </>
        )}
      </BoardSidePanel>
    </section>
  );
}
