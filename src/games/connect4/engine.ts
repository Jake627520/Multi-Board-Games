import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./board";
import { connect4Manifest } from "./manifest";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeConnect4State, serializeConnect4State } from "./serialization";
import type { Connect4Move, Connect4State } from "./types";

export function createConnect4Engine(): GameEngine<Connect4State, Connect4Move> {
  return {
    id: connect4Manifest.id,
    name: connect4Manifest.name,
    description: connect4Manifest.description,
    descriptionEn: connect4Manifest.descriptionEn,
    boardSize: connect4Manifest.boardSize,
    latinName: connect4Manifest.latinName,
    accent: connect4Manifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeConnect4State,
    deserialize: deserializeConnect4State,
    projectView: (state) => ({ ...state, board: state.board.map((row) => [...row]) }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
