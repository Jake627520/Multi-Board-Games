import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./board";
import { chineseCheckersManifest } from "./manifest";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeCheckersState, serializeCheckersState } from "./serialization";
import type { CheckersMove, CheckersState } from "./types";

export function createChineseCheckersEngine(): GameEngine<CheckersState, CheckersMove> {
  return {
    id: chineseCheckersManifest.id,
    name: chineseCheckersManifest.name,
    description: chineseCheckersManifest.description,
    descriptionEn: chineseCheckersManifest.descriptionEn,
    boardSize: chineseCheckersManifest.boardSize,
    latinName: chineseCheckersManifest.latinName,
    accent: chineseCheckersManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeCheckersState,
    deserialize: deserializeCheckersState,
    projectView: (state) => ({ ...state, holes: [...state.holes] }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
