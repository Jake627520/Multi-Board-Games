import { useEffect, useMemo, useRef, useState } from "react";
import { createReversiEngine } from "../../games/reversi/engine";
import { createReversiAiLevel1, createReversiAiLevel2 } from "../../games/reversi/ai";
import { toReversiNotation } from "../../games/reversi/notation";
import { countDiscs } from "../../games/reversi/rules";
import type { ReversiMove, ReversiPlayer, ReversiState } from "../../games/reversi/types";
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
import { reversiMoveCells } from "../move-cells";

function isPass(move: ReversiMove): move is { type: "pass" } {
  return move.type === "pass";
}

export function ReversiBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const availablePlayers = [
    { id: "black" as const, label: t("side.blackStoneFirst") },
    { id: "white" as const, label: t("side.whiteStoneSecond") },
  ];
  const [saved] = useState(() =>
    loadSavedUi(
      "reversi",
      ["black", "white"],
    ),
  );
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "black");

  const engine = useMemo(() => createReversiEngine(), []);
  const aiPlayer = useMemo(
    () => (aiLevel === "l2" ? createReversiAiLevel2() : createReversiAiLevel1()),
    [aiLevel],
  );
  const aiColor: Player | undefined =
    mode === "pve" ? (humanPlayer === "black" ? "white" : "black") : undefined;

  const session = useGameSession<ReversiState, ReversiMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move) => toReversiNotation(move),
    moveCells: reversiMoveCells,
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

  const counts = useMemo(() => countDiscs(viewState.board), [viewState.board]);
  const legalSet = useMemo(() => {
    const set = new Set<string>();
    for (const candidate of legalMoves) {
      if (candidate.type === "place") set.add(`${candidate.row},${candidate.col}`);
    }
    return set;
  }, [legalMoves]);

  const isTouch = useCoarsePointer();
  const canPlace = () =>
    !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);
  const tapConfirm = useTapConfirmPlacement<{ row: number; col: number }>({
    enabled: isTouch,
    onCommit: (coord) => move({ type: "place", row: coord.row, col: coord.col }),
    canAct: canPlace,
  });

  // 只有虛手可下時直接送出。電腦的虛手留給 AI，避免和思考計時器各下一手。
  const passedFor = useRef<ReversiState | null>(null);
  useEffect(() => {
    if (isReplayMode || isGameOver || isAiThinking) return;
    if (mode === "pve" && currentPlayer !== humanPlayer) return;
    if (legalMoves.length !== 1 || !isPass(legalMoves[0])) return;
    if (passedFor.current === viewState) return;
    passedFor.current = viewState;
    tapConfirm.cancelPending();
    move(legalMoves[0]);
  }, [
    currentPlayer,
    humanPlayer,
    isAiThinking,
    isGameOver,
    isReplayMode,
    legalMoves,
    mode,
    move,
    tapConfirm,
    viewState,
  ]);

  useEffect(() => {
    tapConfirm.cancelPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplayMode]);

  function handleCellClick(row: number, col: number) {
    if (!canPlace() || !legalSet.has(`${row},${col}`)) return;
    tapConfirm.selectCell({ row, col });
  }

  function handleReset() {
    if (isReplayMode) return;
    if (!confirmDiscardGame(inProgress, "重新開始")) return;
    tapConfirm.cancelPending();
    reset();
  }

  function handleUndo() {
    tapConfirm.cancelPending();
    undo();
  }

  function handleModeChange(newMode: GameMode) {
    if (newMode === mode) return;
    if (!confirmDiscardGame(inProgress, "切換對戰模式")) return;
    tapConfirm.cancelPending();
    setMode(newMode);
    reset();
  }

  function handleHumanPlayerChange(player: Player) {
    if (player === humanPlayer) return;
    if (!confirmDiscardGame(inProgress, "更換執方")) return;
    tapConfirm.cancelPending();
    setHumanPlayer(player);
    reset();
  }

  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  const formatPlayer = (player: string) => (player === "black" ? t("fp.blackPiece") : t("fp.whitePiece"));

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

        <p className="reversi-score" data-testid="reversi-score">
          {t("reversi.score", { black: counts.black, white: counts.white })}
        </p>

        <div
          className="reversi-board"
          data-testid="reversi-board"
          role="grid"
          aria-label={t("reversi.boardAria")}
        >
          {viewState.board.map((row, r) =>
            row.map((disc: ReversiPlayer | null, c) => {
              const legal = legalSet.has(`${r},${c}`);
              const isLastMove = lastMoveCells.has(`${r},${c}`);
              const isPreview =
                tapConfirm.pending !== null &&
                tapConfirm.pending.row === r &&
                tapConfirm.pending.col === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`reversi-cell${legal ? " legal" : ""}${isLastMove ? " last-move" : ""}`}
                  onClick={() => handleCellClick(r, c)}
                  disabled={
                    !legal ||
                    isGameOver ||
                    isAiThinking ||
                    isReplayMode ||
                    (mode === "pve" && currentPlayer !== humanPlayer)
                  }
                  aria-label={`${r}-${c}${disc ? ` ${disc}` : legal ? ` ${t("cell.drop")}` : ` ${t("cell.empty")}`}`}
                >
                  {disc && <span className={`stone ${disc}`} data-testid={`disc-${disc}`} />}
                  {!disc && isPreview && (
                    <span className={`stone ${currentPlayer} preview`} data-testid="disc-preview" />
                  )}
                </button>
              );
            }),
          )}
        </div>

        {tapConfirm.pending && (
          <TapConfirmBar
            label={`${formatPlayer(currentPlayer)} → ${toReversiNotation({
              type: "place",
              row: tapConfirm.pending.row,
              col: tapConfirm.pending.col,
            })}`}
            onConfirm={tapConfirm.confirmPending}
            onCancel={tapConfirm.cancelPending}
          />
        )}
      </div>

      <BoardSidePanel
        session={session}
        gameId="reversi"
        latinName={engine.latinName}
        name={engine.name}
        badge={t("badge.board", { size: "8 × 8" })}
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
            <div className="muted"><p>{t("reversi.rules")}</p></div>
            <div className="legend">
              <div>{t("reversi.legendBlack")}</div>
              <div>{t("reversi.legendWhite")}</div>
              <div>{t("reversi.legendWin")}</div>
            </div>
          </>
        ) : (
        <>
        <div className="muted">
          <p>
            <strong>黑白棋 Reversi</strong>：
            <br />
            黑方先行。落子必須在直線上夾住至少一枚對方的棋並翻面；八個方向都算。無子可下就虛手，雙方都不能下時，子多的一方勝，同樣多則和。
            <span className="en-rule">
              Black plays first. A move must flank at least one opponent disc in a straight line and flip every such line. Pass when you have no move. When neither side can move, the higher disc count wins; an equal count draws.
            </span>
          </p>
        </div>
        <div className="legend">
          <div>⚫ 黑子 (Black)：先行方 (First)</div>
          <div>⚪ 白子 (White)：後行方 (Second)</div>
          <div>🏆 子多者勝，同數和局 (Most discs wins)</div>
        </div>
        </>
        )}
      </BoardSidePanel>
    </section>
  );
}
