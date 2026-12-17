import type { GameEngine } from "../../core/game/types";
import { chessManifest } from "./manifest";
import { toChessNotation } from "./notation";
import { applyMove, chessResult, createInitialState, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeChessState, serializeChessState } from "./serialization";
import type { ChessMove, ChessState } from "./types";

export function createChessEngine(): GameEngine<ChessState, ChessMove> {
  return {
    id: chessManifest.id,
    name: chessManifest.name,
    description: chessManifest.description,
    descriptionEn: chessManifest.descriptionEn,
    boardSize: chessManifest.boardSize,
    latinName: chessManifest.latinName,
    accent: chessManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeChessState,
    deserialize: deserializeChessState,
    projectView: (state) => ({
      ...state,
      board: state.board.map((row) => row.map((piece) => (piece ? { ...piece } : null))),
      history: [...state.history],
    }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}

export { chessResult, toChessNotation };
