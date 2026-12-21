import { useEffect, useMemo, useState } from "react";
import { createXiangqiEngine } from "../games/xiangqi/engine";
import {
  createXiangqiAiLevel1,
  createXiangqiAiLevel2,
} from "../games/xiangqi/ai";
import { toXiangqiNotation } from "../games/xiangqi/notation";
import { isInCheck } from "../games/xiangqi/rules";
import { useGameSession } from "./hooks/useGameSession";
import { StatusBar } from "./components/StatusBar";
import { type GameMode } from "./components/GameModeSelector";
import { BoardSidePanel } from "./components/BoardSidePanel";
import type { AiLevel } from "./components/AiLevelSelector";
import type { Piece, XiangqiMove, XiangqiState } from "../games/xiangqi/types";
import { PIECE_NAMES } from "../games/xiangqi/notation";
import type { Player } from "../core/game/types";
import type { BoardProps } from "./board-props";
import { useI18n } from "../i18n";
import { confirmDiscardGame } from "./confirm-discard";
import { loadSavedUi } from "./saved-ui";
import { xiangqiMoveCells } from "./move-cells";


export function XiangqiBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const availablePlayers = [
    { id: "red" as const, label: t("side.redFirst") },
    { id: "black" as const, label: t("side.blackSecond") },
  ];
  const engine = useMemo(() => createXiangqiEngine(), []);
  // 自動存檔附帶的 UI 設定：只在掛載時讀一次，當作下面幾個 state 的初始值
  const [saved] = useState(() =>
    loadSavedUi("xiangqi", ["red", "black"])
  );
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const aiPlayer = useMemo(
    () => (aiLevel === "l2" ? createXiangqiAiLevel2() : createXiangqiAiLevel1()),
    [aiLevel]
  );

  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "red");

  const aiColor: Player | undefined =
    mode === "pve" ? (humanPlayer === "red" ? "black" : "red") : undefined;

  const session = useGameSession<XiangqiState, XiangqiMove>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    formatMove: toXiangqiNotation,
    moveCells: xiangqiMoveCells,
    autosave: true,
    autosaveUi: { mode, humanPlayer, aiLevel },
  });

  const {
    viewState,
    currentPlayer,
    isGameOver,
    winner,
    isDraw,
    legalMoves,
    error,
    isAiThinking,
    move,
    undo,
    reset,
    isReplayMode,
    inProgress,
    lastMoveCells,
  } = session;

  const [selected, setSelected] = useState<{ row: number; col: number } | null>(
    null
  );

  const targets = selected && !isReplayMode
    ? legalMoves.filter(
        (m) => m.from.row === selected.row && m.from.col === selected.col
      )
    : [];

  function clickCell(row: number, col: number) {
    if (isAiThinking || isReplayMode || isGameOver) return;
    if (mode === "pve" && currentPlayer !== humanPlayer) return;

    const piece = viewState.board[row][col];

    if (selected) {
      const targetMove = targets.find(
        (m) => m.to.row === row && m.to.col === col
      );
      if (targetMove) {
        const success = move(targetMove);
        if (success) {
          setSelected(null);
          return;
        }
      }
      if (piece?.player === currentPlayer) {
        setSelected({ row, col });
      } else {
        setSelected(null);
      }
      return;
    }

    if (piece?.player === currentPlayer) {
      setSelected({ row, col });
    }
  }

  function handleModeChange(newMode: GameMode) {
    // 點已經選中的模式不是切換：不能清局（先前會呼叫 reset，PvE 局 2 步變 0 步）
    if (newMode === mode) return;
    if (!confirmDiscardGame(inProgress, "切換對戰模式")) return;
    setMode(newMode);
    reset();
    setSelected(null);
  }

  function handleHumanPlayerChange(p: Player) {
    if (p === humanPlayer) return;
    if (!confirmDiscardGame(inProgress, "更換執方")) return;
    setHumanPlayer(p);
    reset();
    setSelected(null);
  }

  function handleAiLevelChange(level: AiLevel) {
    // 只換對手，不動棋局。切換難度把進行中的對局清掉是無預警的資料遺失，
    // 與切換遊戲時會先確認的處理自相矛盾。
    setAiLevel(level);
    setSelected(null);
  }

  function handleReset() {
    if (isReplayMode) return; // 復盤中不可重新開始（按鈕也已停用）
    if (!confirmDiscardGame(inProgress, "重新開始")) return;
    reset();
    setSelected(null);
  }

  function handleUndo() {
    undo();
    setSelected(null);
  }

  // 回報「本局是否已開始」給 App（切換遊戲 / 回首頁前的確認依據）
  // 排除已結束的對局：結束時自動存檔已被清掉，沒有東西需要保存，不該再警告
  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  const formatPlayer = (p: string) => (p === "red" ? t("fp.red") : t("fp.black"));
  const inCheck = isInCheck(viewState, currentPlayer);

  return (
    <section className="game-layout">
      <div className="board-panel">
        <StatusBar
          currentPlayer={currentPlayer}
          isGameOver={isGameOver}
          winner={winner}
          isDraw={isDraw}
          inCheck={inCheck}
          error={error}
          isAiThinking={isAiThinking}
          onUndo={handleUndo}
          onReset={handleReset}
          isReplayMode={isReplayMode}
          formatPlayer={formatPlayer}
        />

        <div className="xiangqi-board" data-testid="xiangqi-board">
          {viewState.board.map((row, r) =>
            row.map((piece, c) => {
              const isSelected = selected?.row === r && selected?.col === c;
              const isTarget = targets.some(
                (m) => m.to.row === r && m.to.col === c
              );
              const isLastMove = lastMoveCells.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  className={`cell ${isSelected ? "selected" : ""} ${
                    isTarget ? "target" : ""
                  } ${isLastMove ? "last-move" : ""}`}
                  onClick={() => clickCell(r, c)}
                  disabled={isAiThinking || isReplayMode}
                  aria-label={`${r}-${c}${
                    piece ? ` ${piece.player} ${piece.type}` : " empty"
                  }`}
                >
                  {piece && (
                    <span
                      className={`piece ${piece.player}`}
                      data-testid={`piece-${piece.player}-${piece.type}`}
                      data-piece-glyph=""
                    >
                      {PIECE_NAMES[piece.player][piece.type]}
                    </span>
                  )}
                </button>
              );
            })
          )}

          {/* 九宮斜線與楚河漢界：純 CSS 疊層，不參與 grid 排列 */}
          <span className="palace palace-black" aria-hidden="true" />
          <span className="palace palace-red" aria-hidden="true" />
          <div className="river" aria-hidden="true">
            {t("xiangqi.river")}
          </div>
        </div>
      </div>

      <BoardSidePanel
        session={session}
        gameId="xiangqi"
        latinName={engine.latinName}
        name={engine.name}
        badge={t("badge.board", { size: "9 × 10" })}
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={availablePlayers}
        onModeChange={handleModeChange}
        onHumanPlayerChange={handleHumanPlayerChange}
        aiLevel={aiLevel}
        onAiLevelChange={handleAiLevelChange}
        formatPlayer={formatPlayer}
        disabled={isAiThinking}
      >
        {locale !== "zh-Hant" ? (
          <>
            <div className="muted">
              <p>{t("xiangqi.rules")}</p>
            </div>
            <div className="legend">
              <div>{t("xiangqi.legendRed")}</div>
              <div>{t("xiangqi.legendBlack")}</div>
              <div>{t("xiangqi.legendTarget")}</div>
            </div>
          </>
        ) : (
        <>
        <div className="muted">
          <p>
            <strong>規則說明 (Rules)</strong>：
            <br />
            • <strong>走法 (Movement)</strong>：車直行、炮隔一子吃、馬走日（蹩馬腳不可行）、象走田（塞象眼不可行）且不過河；士與將帥限走九宮，士走斜、將帥走直線一格。兵/卒過河前只能前進，過河後可左右平移。
            <span className="en-rule">Chariots move straight. Cannons jump over one piece to capture. Horses move in an L-step (blockable). Elephants move 2 diagonal steps on home side. Advisors &amp; Generals stay in palace. Soldiers move forward, gaining horizontal moves across river.</span>
            • <strong>將軍 (Check)</strong>：任一著法使對方將帥立即受攻擊即為將軍，被將方必須應將；兩方將帥不可在同一直線上直接照面（白臉將）。
            <span className="en-rule">Direct threat to the enemy General is Check. Players must respond. Generals cannot face each other directly on an open file (Flying General rule).</span>
            • <strong>勝負 (End Game)</strong>：對方被將死或無合法著法（困斃）即獲勝；長將判負；其餘循環局面三次重複即和局（長捉判負尚未實作）。
            <span className="en-rule">Checkmate or stalemate the enemy King to win. Perpetual check results in a loss or draw.</span>
          </p>
        </div>

        <div className="legend">
          <div>🟥 紅方 (Red)：先行 (First)</div>
          <div>⬛ 黑方 (Black)：後行 (Second)</div>
          <div>● 可移動之合法落點 (Legal Target)</div>
        </div>
        </>
        )}
      </BoardSidePanel>
    </section>
  );
}