import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ANIMAL_LABEL, denOwner, isRiver, trapOwner } from "../../games/jungle/board";
import { createJungleEngine } from "../../games/jungle/engine";
import { createJungleAiLevel1, createJungleAiLevel2 } from "../../games/jungle/ai";
import { toJungleNotation } from "../../games/jungle/notation";
import type { JungleMove, JunglePiece, JungleState } from "../../games/jungle/types";
import type { Player, Position } from "../../core/game/types";
import { useGameSession } from "../hooks/useGameSession";
import { useCoarsePointer } from "../hooks/useCoarsePointer";
import { useTapConfirmPlacement } from "../hooks/useTapConfirmPlacement";
import { StatusBar } from "./StatusBar";
import { TapConfirmBar } from "./TapConfirmBar";
import { type GameMode } from "./GameModeSelector";
import { BoardSidePanel } from "./BoardSidePanel";
import type { AiLevel } from "./AiLevelSelector";
import type { BoardProps } from "../board-props";
import { useI18n, type MessageKey } from "../../i18n";
import { presentNotation } from "../../i18n/present";
import { confirmDiscardGame } from "../confirm-discard";
import { loadSavedUi } from "../saved-ui";
import { jungleMoveCells } from "../move-cells";

const ANIMAL_KEY: Record<JunglePiece["animal"], MessageKey> = {
  rat: "jungle.animal.rat",
  cat: "jungle.animal.cat",
  dog: "jungle.animal.dog",
  wolf: "jungle.animal.wolf",
  leopard: "jungle.animal.leopard",
  tiger: "jungle.animal.tiger",
  lion: "jungle.animal.lion",
  elephant: "jungle.animal.elephant",
};

export function JungleBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const availablePlayers = [
    { id: "black" as const, label: t("side.jungleBlack") },
    { id: "red" as const, label: t("side.jungleRed") },
  ];
  const terrainName = (row: number, col: number): string => {
    if (denOwner(row, col)) return ` ${t("jungle.den")}`;
    if (trapOwner(row, col)) return ` ${t("jungle.trap")}`;
    if (isRiver(row, col)) return ` ${t("jungle.river")}`;
    return "";
  };
  const [saved] = useState(() =>
    loadSavedUi(
      "jungle",
      ["black", "red"],
    ),
  );
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "black");
  const [selected, setSelected] = useState<Position | null>(null);

  const engine = useMemo(() => createJungleEngine(), []);
  const aiPlayer = useMemo(
    () => (aiLevel === "l2" ? createJungleAiLevel2() : createJungleAiLevel1()),
    [aiLevel],
  );
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "black" ? "red" : "black") : undefined;

  const session = useGameSession<JungleState, JungleMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: (move, before) => toJungleNotation(move, before.board[move.from.row][move.from.col]),
    moveCells: jungleMoveCells,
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
    const bySquare = new Map<string, JungleMove>();
    if (selected === null) return bySquare;
    for (const candidate of legalMoves) {
      if (candidate.from.row === selected.row && candidate.from.col === selected.col) {
        bySquare.set(`${candidate.to.row},${candidate.to.col}`, candidate);
      }
    }
    return bySquare;
  }, [legalMoves, selected]);

  const isTouch = useCoarsePointer();
  const canAct = () =>
    !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);
  const tapConfirm = useTapConfirmPlacement<JungleMove>({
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

  function handleSquareClick(row: number, col: number) {
    if (!canAct()) return;
    const occupant = viewState.board[row][col];
    if (occupant?.player === currentPlayer) {
      tapConfirm.cancelPending();
      setSelected(selected?.row === row && selected.col === col ? null : { row, col });
      return;
    }
    const chosen = destinations.get(`${row},${col}`);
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

  const formatPlayer = (player: string) => (player === "black" ? t("fp.black") : t("fp.red"));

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

        <div className="jungle-board" data-testid="jungle-board" role="grid" aria-label={t("jungle.boardAria")}>
          {viewState.board.map((row, r) =>
            row.map((animal: JunglePiece | null, c) => {
              const key = `${r},${c}`;
              const legal = destinations.has(key);
              const isLastMove = lastMoveCells.has(key);
              const isSelected = selected?.row === r && selected.col === c;
              const own = animal?.player === currentPlayer && canAct();
              const terrain = [
                denOwner(r, c) ? "den" : "",
                trapOwner(r, c) ? "trap" : "",
                isRiver(r, c) ? "river" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={key}
                  type="button"
                  className={`jungle-cell${terrain ? ` ${terrain}` : ""}${legal ? " legal" : ""}${isSelected ? " selected" : ""}${isLastMove ? " last-move" : ""}`}
                  onClick={() => handleSquareClick(r, c)}
                  disabled={!own && !legal}
                  aria-label={`${r}-${c}${animal ? ` ${animal.player} ${locale === "zh-Hant" ? ANIMAL_LABEL[animal.animal] : t(ANIMAL_KEY[animal.animal])}` : legal ? ` ${t("cell.step")}` : terrainName(r, c)}`}
                >
                  {animal && (
                    <span className={`piece ${animal.player}`} data-rank={ANIMAL_LABEL[animal.animal]} data-piece-glyph="">
                      {ANIMAL_LABEL[animal.animal]}
                    </span>
                  )}
                </button>
              );
            }),
          )}
        </div>

        {tapConfirm.pending && (
          <TapConfirmBar
            label={`${formatPlayer(currentPlayer)} → ${presentNotation(locale, toJungleNotation(
              tapConfirm.pending,
              viewState.board[tapConfirm.pending.from.row][tapConfirm.pending.from.col],
            ))}`}
            onConfirm={tapConfirm.confirmPending}
            onCancel={tapConfirm.cancelPending}
          />
        )}
      </div>

      <BoardSidePanel
        session={session}
        gameId="jungle"
        latinName={engine.latinName}
        name={engine.name}
        badge={t("badge.board", { size: "7 × 9" })}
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
            <div className="muted"><p>{t("jungle.rules")}</p></div>
            <div className="legend">
              <div>{t("jungle.legendBlack")}</div>
              <div>{t("jungle.legendRed")}</div>
              <div>{t("jungle.legendWin")}</div>
            </div>
          </>
        ) : (
        <>
        <div className="muted">
          <p>
            <strong>鬥獸棋 Jungle</strong>：
            <br />
            黑方先走（傳統棋具的藍方，這裡用黑子）。八獸由小到大：鼠貓狗狼豹虎獅象。大吃小，同級可互吃；鼠在陸上能吃象，象不能吃沒掉進陷阱的鼠。只有鼠能下水。獅、虎可直線跳過河，河裡有鼠就跳不成。掉進對方陷阱的獸誰都能吃。走進對方獸穴就贏，自己沒有合法步就輸。
            <span className="en-rule">
              Black moves first, in place of the published blue side. Rat captures elephant from land. Lions and tigers leap the river. Enter the enemy den to win. No legal move loses.
            </span>
          </p>
        </div>
        <div className="legend">
          <div>⚫ 黑方 (Black)：先手，在上方 (First, top)</div>
          <div>🔴 紅方 (Red)：後手，在下方 (Second, bottom)</div>
          <div>🏆 入對方獸穴勝；無步可走負 (Den, or no move)</div>
        </div>
        </>
        )}
      </BoardSidePanel>
    </section>
  );
}
