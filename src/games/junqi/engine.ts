import type { GameEngine, GameViewContext } from "../../core/game/types";
import { junqiManifest } from "./manifest";
import { applyMove, createInitialState, getLegalMoves, getWinner, isGameOver, projectJunqiView } from "./rules";
import { deserializeJunqiState, serializeJunqiState } from "./serialization";
import type { JunqiMove, JunqiState, JunqiViewState } from "./types";

export function createJunqiEngine(): GameEngine<JunqiState, JunqiMove, JunqiViewState> {
  return {
    id: junqiManifest.id,
    name: junqiManifest.name,
    description: junqiManifest.description,
    descriptionEn: junqiManifest.descriptionEn,
    boardSize: junqiManifest.boardSize,
    latinName: junqiManifest.latinName,
    accent: junqiManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeJunqiState,
    deserialize: deserializeJunqiState,
    projectView: (state, context: GameViewContext) => projectJunqiView(state, context),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
