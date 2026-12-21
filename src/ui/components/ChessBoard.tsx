import { useEffect, useMemo, useState } from "react";
import type { Player } from "../../core/game/types";
import { createChessAiLevel1, createChessAiLevel2 } from "../../games/chess/ai";
import { chessResult, createChessEngine } from "../../games/chess/engine";
import { toChessNotation } from "../../games/chess/notation";
import type { ChessMove, ChessState, PromotionKind } from "../../games/chess/types";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { confirmDiscardGame } from "../confirm-discard";
import { useGameSession } from "../hooks/useGameSession";
import { chessMoveCells } from "../move-cells";
import { loadSavedUi } from "../saved-ui";
import type { AiLevel } from "./AiLevelSelector";
import { BoardSidePanel } from "./BoardSidePanel";
import type { GameMode } from "./GameModeSelector";
import { StatusBar } from "./StatusBar";

const FILES = "abcdefgh";
const PROMOTIONS: readonly PromotionKind[] = ["q", "r", "b", "n"];

function squareLabel(row: number, col: number): string {
  return `${FILES[col] ?? "?"}${8 - row}`;
}

export function ChessBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t } = useI18n();
  const players = useMemo(
    () => [
      { id: "white" as const, label: t("chess.white") },
      { id: "black" as const, label: t("chess.black") },
    ],
    [t],
  );
  const [saved] = useState(() => loadSavedUi("chess", ["white", "black"]));
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "white");
  const [selected, setSelected] = useState<ChessMove["from"] | null>(null);
  const engine = useMemo(() => createChessEngine(), []);
  const aiPlayer = useMemo(() => (aiLevel === "l2" ? createChessAiLevel2() : createChessAiLevel1()), [aiLevel]);
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "white" ? "black" : "white") : undefined;
  const session = useGameSession<ChessState, ChessMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move, before) => toChessNotation(before, move),
    moveCells: chessMoveCells,
    autosave: true,
    autosaveUi: { mode, humanPlayer, aiLevel },
  });
  const { viewState, currentPlayer, isGameOver, winner, isDraw, error, isAiThinking, legalMoves, move, undo, reset, isReplayMode, inProgress } = session;
  const result = chessResult(viewState);
  const canAct = !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);

  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  const targets = selected
    ? legalMoves.filter((candidate) => candidate.from.row === selected.row && candidate.from.col === selected.col)
    : [];
  const promotionChoices = targets.filter((candidate) => candidate.promotion);
  const waitingPromotion = promotionChoices.length > 1 && new Set(promotionChoices.map((candidate) => `${candidate.to.row},${candidate.to.col}`)).size === 1;

  function handleReset() {
    if (isReplayMode || !confirmDiscardGame(inProgress, t("confirm.restart"))) return;
    setSelected(null);
    reset();
  }

  function play(candidate: ChessMove) {
    setSelected(null);
    move(candidate);
  }

  function handleCell(row: number, col: number) {
    if (!canAct) return;
    const piece = viewState.board[row]?.[col];
    if (selected && piece?.color === currentPlayer) {
      setSelected({ row, col });
      return;
    }
    if (!selected) {
      if (piece?.color === currentPlayer) setSelected({ row, col });
      return;
    }
    const choices = legalMoves.filter(
      (candidate) => candidate.from.row === selected.row && candidate.from.col === selected.col && candidate.to.row === row && candidate.to.col === col,
    );
    if (choices.length === 1) play(choices[0] as ChessMove);
    else if (choices.length > 1) setSelected({ row: selected.row, col: selected.col });
    else if (piece?.color === currentPlayer) setSelected({ row, col });
    else setSelected(null);
  }

  const reason =
    result.over && result.reason === "checkmate"
      ? t("chess.checkmate")
      : result.over && result.reason === "stalemate"
        ? t("chess.stalemate")
        : result.over && result.reason === "repetition"
          ? t("chess.repetition")
          : result.over && result.reason === "fifty-move"
            ? t("chess.fifty")
            : result.over && result.reason === "insufficient"
              ? t("chess.material")
              : "";

  return (
    <section className="game-layout">
      <div className="board-panel">
        <StatusBar
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          winner={winner}
          isDraw={isDraw}
          inCheck={result.over === false && result.inCheck}
          error={error}
          isAiThinking={isAiThinking}
          onUndo={() => {
            setSelected(null);
            undo();
          }}
          onReset={handleReset}
          isReplayMode={isReplayMode}
          formatPlayer={(player) => (player === "white" ? t("chess.white") : t("chess.black"))}
        />
        {reason && <p className="chess-reason" data-testid="chess-reason">{reason}</p>}
        <div className="chess-board" data-testid="chess-board" role="grid" aria-label={t("chess.boardAria")}>
          {viewState.board.map((row, r) =>
            row.map((cell, c) => {
              const dark = (r + c) % 2 === 1;
              const legal = targets.some((candidate) => candidate.to.row === r && candidate.to.col === c);
              const picked = selected?.row === r && selected?.col === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`chess-cell${dark ? " dark" : ""}${legal ? " legal" : ""}${picked ? " picked" : ""}`}
                  onClick={() => handleCell(r, c)}
                  aria-label={`${squareLabel(r, c)}${cell ? ` ${cell.color} ${cell.kind}` : ""}`}
                >
                  {cell && <span className={`chess-piece ${cell.color}`}>{cell.kind.toUpperCase()}</span>}
                </button>
              );
            }),
          )}
        </div>
        {waitingPromotion && selected && (
          <div className="chess-promote" data-testid="chess-promote">
            <span>{t("chess.promote")}</span>
            {PROMOTIONS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => {
                  const choice = promotionChoices.find((candidate) => candidate.promotion === kind);
                  if (choice) play(choice);
                }}
              >
                {kind.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>
      <BoardSidePanel
        session={session}
        gameId="chess"
        latinName={engine.latinName}
        name={engine.name}
        badge="8 × 8"
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={players}
        onModeChange={(next) => {
          if (next === mode || !confirmDiscardGame(inProgress, t("confirm.mode"))) return;
          setMode(next);
          setSelected(null);
          reset();
        }}
        onHumanPlayerChange={(player) => {
          if (player === humanPlayer || !confirmDiscardGame(inProgress, t("confirm.side"))) return;
          setHumanPlayer(player);
          setSelected(null);
          reset();
        }}
        aiLevel={aiLevel}
        aiLevelLabels={{ heading: t("ai.heading"), l1: "Level 1", l2: "Level 2" }}
        onAiLevelChange={setAiLevel}
        formatPlayer={(player) => (player === "white" ? t("chess.white") : t("chess.black"))}
        disabled={isAiThinking}
      />
    </section>
  );
}
