import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./setup";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import type { XiangqiMove, XiangqiState } from "./types";
import { deserializeXiangqiState, serializeXiangqiState } from "./serialization";
import { xiangqiManifest } from "./manifest";

export function createXiangqiEngine(): GameEngine<XiangqiState, XiangqiMove> {
  return {
    id: xiangqiManifest.id,
    name: xiangqiManifest.name,
    description: xiangqiManifest.description,
    descriptionEn: xiangqiManifest.descriptionEn,
    boardSize: xiangqiManifest.boardSize,
    latinName: xiangqiManifest.latinName,
    accent: xiangqiManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves: (state) => getLegalMoves(state),
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeXiangqiState,
    deserialize: deserializeXiangqiState,
    projectView: (state) => ({ ...state, board: state.board.map((row) => [...row]) }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}