import type { GameEngine } from "../../core/game/types";
import { createInitialState } from "./board";
import { jungleManifest } from "./manifest";
import { applyMove, getLegalMoves, getWinner, isGameOver } from "./rules";
import { deserializeJungleState, serializeJungleState } from "./serialization";
import type { JungleMove, JungleState } from "./types";

export function createJungleEngine(): GameEngine<JungleState, JungleMove> {
  return {
    id: jungleManifest.id,
    name: jungleManifest.name,
    description: jungleManifest.description,
    descriptionEn: jungleManifest.descriptionEn,
    boardSize: jungleManifest.boardSize,
    latinName: jungleManifest.latinName,
    accent: jungleManifest.accent,
    createInitialState,
    getCurrentPlayer: (state) => state.currentPlayer,
    getLegalMoves,
    applyMove,
    isGameOver,
    getWinner,
    serialize: serializeJungleState,
    deserialize: deserializeJungleState,
    projectView: (state) => ({
      ...state,
      board: state.board.map((row) => row.map((cell) => (cell === null ? null : { ...cell }))),
    }),
    serializeView: (viewState) => JSON.stringify(viewState),
  };
}
