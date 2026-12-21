import { useEffect, useMemo, useState } from "react";
import type { GameViewContext, Player, Position } from "../../core/game/types";
import { createJunqiAiLevel1, createJunqiAiLevel2 } from "../../games/junqi/ai";
import { isCamp, isHeadquarters } from "../../games/junqi/board";
import { createJunqiEngine } from "../../games/junqi/engine";
import { toJunqiNotation } from "../../games/junqi/notation";
import type { JunqiMove, JunqiRank, JunqiState, JunqiViewState } from "../../games/junqi/types";
import { useI18n } from "../../i18n";
import type { BoardProps } from "../board-props";
import { confirmDiscardGame } from "../confirm-discard";
import { useGameSession } from "../hooks/useGameSession";
import { junqiMoveCells } from "../move-cells";
import { loadSavedUi } from "../saved-ui";
import type { AiLevel } from "./AiLevelSelector";
import { BoardSidePanel } from "./BoardSidePanel";
import type { GameMode } from "./GameModeSelector";
import { StatusBar } from "./StatusBar";

const RANK_TEXT: Record<JunqiRank, { "zh-Hant": string; en: string; ja: string; ko: string }> = {
  commander: { "zh-Hant": "司令", en: "Cmdr", ja: "司令", ko: "사령" },
  general: { "zh-Hant": "軍長", en: "Gen", ja: "軍長", ko: "군장" },
  "major-general": { "zh-Hant": "師長", en: "MajG", ja: "師長", ko: "사장" },
  brigadier: { "zh-Hant": "旅長", en: "Brig", ja: "旅長", ko: "여장" },
  colonel: { "zh-Hant": "團長", en: "Col", ja: "団長", ko: "단장" },
  major: { "zh-Hant": "營長", en: "Maj", ja: "営長", ko: "영장" },
  captain: { "zh-Hant": "連長", en: "Capt", ja: "連長", ko: "연장" },
  lieutenant: { "zh-Hant": "排長", en: "Lt", ja: "排長", ko: "배장" },
  engineer: { "zh-Hant": "工兵", en: "Eng", ja: "工兵", ko: "공병" },
  bomb: { "zh-Hant": "炸彈", en: "Bomb", ja: "爆弾", ko: "폭탄" },
  mine: { "zh-Hant": "地雷", en: "Mine", ja: "地雷", ko: "지뢰" },
  flag: { "zh-Hant": "軍旗", en: "Flag", ja: "軍旗", ko: "군기" },
};

export function JunqiBoard({ onProgressChange, initialMode }: BoardProps) {
  const { t, locale } = useI18n();
  const players = useMemo(
    () => [
      { id: "red" as const, label: t("junqi.red") },
      { id: "black" as const, label: t("junqi.black") },
    ],
    [t],
  );
  const [saved] = useState(() => loadSavedUi("junqi", ["red", "black"]));
  const [aiLevel, setAiLevel] = useState<AiLevel>(saved.aiLevel ?? "l1");
  const [mode, setMode] = useState<GameMode>(saved.mode ?? initialMode ?? "pvp");
  const [humanPlayer, setHumanPlayer] = useState<Player>(saved.humanPlayer ?? "red");
  const [seated, setSeated] = useState<Player>(saved.humanPlayer ?? "red");
  const [selected, setSelected] = useState<Position | null>(null);
  const [trayId, setTrayId] = useState<string | null>(null);
  const engine = useMemo(() => createJunqiEngine(), []);
  const aiPlayer = useMemo(() => (aiLevel === "l2" ? createJunqiAiLevel2() : createJunqiAiLevel1()), [aiLevel]);
  const aiColor: Player | undefined = mode === "pve" ? (humanPlayer === "red" ? "black" : "red") : undefined;
  const viewer = mode === "pve" ? humanPlayer : seated;
  const viewContext = useMemo<GameViewContext>(() => ({ role: "player", player: viewer }), [viewer]);
  const session = useGameSession<JunqiState, JunqiMove, JunqiViewState>(engine, {
    aiPlayer: mode === "pve" ? aiPlayer : undefined,
    aiColor,
    viewContext,
    formatMove: (move) => toJunqiNotation(move),
    moveCells: junqiMoveCells,
    autosave: true,
    autosaveUi: { mode, humanPlayer, aiLevel },
  });
  const { viewState, currentPlayer, isGameOver, winner, isDraw, error, isAiThinking, legalMoves, move, undo, reset, isReplayMode, inProgress } = session;
  const curtain = mode === "pvp" && !isGameOver && !isReplayMode && seated !== currentPlayer;
  const canAct = !curtain && !isGameOver && !isAiThinking && !isReplayMode && (mode !== "pve" || currentPlayer === humanPlayer);

  useEffect(() => {
    onProgressChange?.(inProgress);
  }, [inProgress, onProgressChange]);

  function label(rank: JunqiRank): string {
    return RANK_TEXT[rank][locale];
  }

  function handleReset() {
    if (isReplayMode || !confirmDiscardGame(inProgress, t("confirm.restart"))) return;
    setSelected(null);
    setTrayId(null);
    setSeated(humanPlayer);
    reset();
  }

  function handleCell(row: number, col: number) {
    if (!canAct) return;
    const deploying = viewState.phase === "deploy-red" || viewState.phase === "deploy-black";
    if (deploying) {
      const occupied = viewState.board[row]?.[col];
      if (occupied && occupied.owner === currentPlayer) {
        move({ type: "unplace", row, col });
        return;
      }
      if (!trayId) return;
      const place = legalMoves.find((candidate) => candidate.type === "place" && candidate.pieceId === trayId && candidate.row === row && candidate.col === col);
      if (place) move(place);
      return;
    }
    const piece = viewState.board[row]?.[col];
    if (selected) {
      const step = legalMoves.find(
        (candidate) => candidate.type === "move" && candidate.from.row === selected.row && candidate.from.col === selected.col && candidate.to.row === row && candidate.to.col === col,
      );
      if (step) {
        setSelected(null);
        move(step);
        return;
      }
    }
    if (piece && piece.owner === currentPlayer && piece.rank) setSelected({ row, col });
    else setSelected(null);
  }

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
          onUndo={() => {
            setSelected(null);
            undo();
          }}
          onReset={handleReset}
          isReplayMode={isReplayMode}
          formatPlayer={(player) => (player === "red" ? t("junqi.red") : t("junqi.black"))}
        />
        {curtain ? (
          <div className="junqi-curtain" data-testid="junqi-curtain">
            <p>{t("junqi.handoff")}</p>
            <button type="button" onClick={() => setSeated(currentPlayer)}>
              {t("junqi.look")}
            </button>
          </div>
        ) : (
          <div className="junqi-board" data-testid="junqi-board" role="grid" aria-label={t("junqi.boardAria")}>
            {viewState.board.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`junqi-cell${isCamp(r, c) ? " camp" : ""}${isHeadquarters(r, c) ? " hq" : ""}${selected?.row === r && selected?.col === c ? " picked" : ""}`}
                  onClick={() => handleCell(r, c)}
                  aria-label={`${r}-${c}${cell?.rank ? ` ${label(cell.rank)}` : cell ? ` ${t("junqi.hidden")}` : ""}`}
                >
                  {cell ? (cell.rank ? label(cell.rank) : "？") : ""}
                </button>
              )),
            )}
          </div>
        )}
        {!curtain && (viewState.phase === "deploy-red" || viewState.phase === "deploy-black") && (
          <div className="junqi-tray" data-testid="junqi-tray">
            <span>{t("junqi.pool")}</span>
            <div>
              {viewState.pool.map((piece) => (
                <button key={piece.id} type="button" className={trayId === piece.id ? "active" : ""} onClick={() => setTrayId(piece.id)}>
                  {label(piece.rank)}
                </button>
              ))}
            </div>
            <div className="actions">
              <button
                type="button"
                data-testid="junqi-auto"
                onClick={() => {
                  const auto = legalMoves.find((candidate) => candidate.type === "auto-place");
                  if (auto) move(auto);
                }}
              >
                {t("junqi.auto")}
              </button>
              <button
                type="button"
                data-testid="junqi-ready"
                disabled={!legalMoves.some((candidate) => candidate.type === "ready")}
                onClick={() => move({ type: "ready" })}
              >
                {t("junqi.ready")}
              </button>
            </div>
          </div>
        )}
      </div>
      <BoardSidePanel
        session={session}
        gameId="junqi"
        latinName={engine.latinName}
        name={engine.name}
        badge="12 × 5"
        mode={mode}
        humanPlayer={humanPlayer}
        availablePlayers={players}
        onModeChange={(next) => {
          if (next === mode || !confirmDiscardGame(inProgress, t("confirm.mode"))) return;
          setMode(next);
          setSelected(null);
          setSeated(humanPlayer);
          reset();
        }}
        onHumanPlayerChange={(player) => {
          if (player === humanPlayer || !confirmDiscardGame(inProgress, t("confirm.side"))) return;
          setHumanPlayer(player);
          setSeated(player);
          setSelected(null);
          reset();
        }}
        aiLevel={aiLevel}
        aiLevelLabels={{ heading: t("ai.heading"), l1: "Level 1", l2: "Level 2" }}
        onAiLevelChange={setAiLevel}
        formatPlayer={(player) => (player === "red" ? t("junqi.red") : t("junqi.black"))}
        disabled={isAiThinking}
      />
    </section>
  );
}
