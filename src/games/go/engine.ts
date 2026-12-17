import type { GameEngine } from "../../core/game/types";
import { goManifest } from "./manifest";
import { applyMove, createInitialState, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeGoState, serializeGoState } from "./serialization";
import type { GoMove, GoState } from "./types";

export function createGoEngine(): GameEngine<GoState, GoMove> {
  return {
    id: goManifest.id,
    name: goManifest.name,
    description: goManifest.description,
    descriptionEn: goManifest.descriptionEn,
    boardSize: goManifest.boardSize,
    latinName: goManifest.latinName,
    accent: goManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeGoState,
    deserialize: deserializeGoState,
    projectView: (state) => ({
      ...state,
      board: state.board.map((row) => [...row]),
      seen: [...state.seen],
    }),
    serializeView: (viewState) => JSON.stringify({ ...viewState, seen: viewState.seen.length }),
  };
}
