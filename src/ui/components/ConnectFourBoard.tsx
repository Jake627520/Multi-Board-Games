import { useEffect, useMemo, useState } from "react";
import { createConnect4Engine } from "../../games/connect4/engine";
import { createConnect4AiLevel1, createConnect4AiLevel2 } from "../../games/connect4/ai";
import { toConnect4Notation } from "../../games/connect4/notation";
import type { Connect4Move, Connect4Player, Connect4State } from "../../games/connect4/types";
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
import { connect4MoveCells } from "../move-cells";

export function ConnectFourBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const availablePlayers = [
    { id: "red" as const, label: t("side.redStoneFirst") },
    { id: "black" as const, label: t("side.blackStoneSecond") },
  ];
  const [saved] = useState(() =>
    loadSavedUi(
      "connect4",
      ["red", "black"],
    ),
  );
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "red");

  const engine = useMemo(() => createConnect4Engine(), []);
  const aiPlayer = useMemo(
    () => (aiLevel === "l2" ? createConnect4AiLevel2() : createConnect4AiLevel1()),
    [aiLevel],
  );
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "red" ? "black" : "red") : undefined;

  const session = useGameSession<Connect4State, Connect4Move>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move) => toConnect4Notation(move),
    moveCells: connect4MoveCells,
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

  const landing = useMemo(() => {
    const byCol = new Map<number, Connect4Move>();
    for (const candidate of legalMoves) byCol.set(candidate.col, candidate);
    return byCol;
  }, [legalMoves]);

  const isTouch = useCoarsePointer();
  const canAct = () =>
    !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);
  const tapConfirm = useTapConfirmPlacement<Connect4Move>({
    enabled: isTouch,
    onCommit: (chosen) => move(chosen),
    canAct,
  });

  useEffect(() => {
    tapConfirm.cancelPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplayMode]);

  function handleCellClick(col: number) {
    if (!canAct()) return;
    const chosen = landing.get(col);
    if (!chosen) return;
    tapConfirm.selectCell(chosen);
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

        <div className="connect4-board" data-testid="connect4-board" role="grid" aria-label={t("c4.boardAria")}>
          {viewState.board.map((row, r) =>
            row.map((disc: Connect4Player | null, c) => {
              const drop = landing.get(c);
              const columnOpen = drop !== undefined;
              const legal = columnOpen && disc === null;
              const isLastMove = lastMoveCells.has(`${r},${c}`);
              const isPreview =
                tapConfirm.pending !== null && tapConfirm.pending.row === r && tapConfirm.pending.col === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`connect4-cell${legal ? " legal" : ""}${isLastMove ? " last-move" : ""}`}
                  onClick={() => handleCellClick(c)}
                  disabled={!columnOpen || disc !== null || !canAct()}
                  aria-label={`${r}-${c}${disc ? ` ${disc}` : legal ? ` ${t("cell.drop")}` : ""}`}
                >
                  {disc && <span className={`stone ${disc}`} />}
                  {!disc && isPreview && <span className={`stone ${currentPlayer} preview`} />}
                </button>
              );
            }),
          )}
        </div>

        {tapConfirm.pending && (
          <TapConfirmBar
            label={`${formatPlayer(currentPlayer)} → ${toConnect4Notation(tapConfirm.pending)}`}
            onConfirm={tapConfirm.confirmPending}
            onCancel={tapConfirm.cancelPending}
          />
        )}
      </div>

      <BoardSidePanel
        session={session}
        gameId="connect4"
        latinName={engine.latinName}
        name={engine.name}
        badge={t("badge.board", { size: "7 × 6" })}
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
            <div className="muted"><p>{t("c4.rules")}</p></div>
            <div className="legend">
              <div>{t("c4.legendRed")}</div>
              <div>{t("c4.legendBlack")}</div>
              <div>{t("c4.legendWin")}</div>
            </div>
          </>
        ) : (
        <>
        <div className="muted">
          <p>
            <strong>四子棋 Connect Four</strong>：
            <br />
            紅方先行。點一欄，棋子落到該欄最低的空位。橫、直、斜先連成四子者勝；棋盤下滿又沒有四連就是和局。不能把底下的子抽出來。
            <span className="en-rule">
              Red plays first. A piece drops to the lowest empty cell. Four in a row wins. A full board draws. Pieces are not popped out. Black stands in for the usual yellow.
            </span>
          </p>
        </div>
        <div className="legend">
          <div>🔴 紅子 (Red)：先行方 (First)</div>
          <div>⚫ 黑子 (Black)：後行方 (Second)</div>
          <div>🏆 連四勝，滿盤和 (Four wins, full board draws)</div>
        </div>
        </>
        )}
      </BoardSidePanel>
    </section>
  );
}
