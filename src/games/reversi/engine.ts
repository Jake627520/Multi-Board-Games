import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./board";
import { reversiManifest } from "./manifest";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeReversiState, serializeReversiState } from "./serialization";
import type { ReversiMove, ReversiState } from "./types";

export function createReversiEngine(): GameEngine<ReversiState, ReversiMove> {
  return {
    id: reversiManifest.id,
    name: reversiManifest.name,
    description: reversiManifest.description,
    descriptionEn: reversiManifest.descriptionEn,
    boardSize: reversiManifest.boardSize,
    latinName: reversiManifest.latinName,
    accent: reversiManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeReversiState,
    deserialize: deserializeReversiState,
    projectView: (state) => ({ ...state, board: state.board.map((row) => [...row]) }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
