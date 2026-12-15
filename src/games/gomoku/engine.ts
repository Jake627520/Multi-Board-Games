import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./board";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import type { GomokuMove, GomokuRuleMode, GomokuState } from "./types";
import { deserializeGomokuState, serializeGomokuState } from "./serialization";
import { gomokuManifest } from "./manifest";

export function createGomokuEngine(
  ruleMode: GomokuRuleMode = "freestyle"
): GameEngine<GomokuState, GomokuMove> {
  return {
    id: gomokuManifest.id,
    name: gomokuManifest.name,
    description: gomokuManifest.description,
    descriptionEn: gomokuManifest.descriptionEn,
    boardSize: gomokuManifest.boardSize,
    latinName: gomokuManifest.latinName,
    accent: gomokuManifest.accent,
    createInitialState: () => createInitialState(ruleMode),
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeGomokuState,
    deserialize: deserializeGomokuState,
    projectView: (state) => ({ ...state, board: state.board.map((row) => [...row]) }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
