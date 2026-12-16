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
import { confirmDiscardGame } from "../confirm-discard";
import { loadSavedUi } from "../saved-ui";
import { connect4MoveCells } from "../move-cells";

const AVAILABLE_PLAYERS: { id: Player; label: string }[] = [
  { id: "red", label: "🔴 紅子（先手）" },
  { id: "black", label: "⚫ 黑子（後手）" },
];

export function ConnectFourBoard({ onProgressChange, initialMode }: BoardProps) {
  const [saved] = useState(() =>
    loadSavedUi(
      "connect4",
      AVAILABLE_PLAYERS.map((player) => player.id),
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

  const formatPlayer = (player: string) => (player === "red" ? "紅子 (Red)" : "黑子 (Black)");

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

        <div className="connect4-board" data-testid="connect4-board" role="grid" aria-label="7x6 四子棋盤">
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
                  aria-label={`${r}-${c}${disc ? ` ${disc}` : legal ? " 可落子" : ""}`}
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
        latinName={engine.latinName}
        name={engine.name}
        badge="7 × 6 棋盤"
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={AVAILABLE_PLAYERS}
        onModeChange={handleModeChange}
        onHumanPlayerChange={handleHumanPlayerChange}
        aiLevel={aiLevel}
        onAiLevelChange={setAiLevel}
        formatPlayer={formatPlayer}
        disabled={isAiThinking}
      >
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
      </BoardSidePanel>
    </section>
  );
}
