import type { GameEngine, GameViewContext, Player } from "../../core/game/types";
import { createInitialBoard } from "./board";
import { applyMoveUnchecked, getLegalMoves, getWinner, isGameOver, projectBanqiView } from "./rules";
import type { BanqiFullState, BanqiMove, BanqiPlayer, BanqiState, BanqiViewState } from "./types";
import { deserializeBanqiState, serializeBanqiState } from "./serialization";
import { banqiManifest } from "./manifest";

export class BanqiEngine implements GameEngine<BanqiFullState, BanqiMove, BanqiViewState> {
  readonly id = banqiManifest.id;
  readonly name = banqiManifest.name;
  readonly description = banqiManifest.description;
  readonly descriptionEn = banqiManifest.descriptionEn;
  readonly boardSize = banqiManifest.boardSize;
  readonly latinName = banqiManifest.latinName;
  readonly accent = banqiManifest.accent;

  createInitialState(): BanqiFullState {
    return {
      board: createInitialBoard(),
      currentPlayer: "red", // placeholder until first flip
      player1Color: null,
      winner: null,
      moveNumber: 0,
    };
  }

  getCurrentPlayer(state: BanqiFullState): Player {
    return state.currentPlayer;
  }

  /**
   * 首翻決定顏色：翻之前沒有人有顏色，currentPlayer 只是「先手」的佔位。
   * 這一手若讓 player1Color 從無到有，翻的人就是那個顏色（player1Color 即
   * 先手的顏色）。其餘每一手顏色早已確定，走棋前的 currentPlayer 就是走的人。
   */
  moverOf(before: BanqiFullState, after: BanqiFullState): Player {
    if (before.player1Color === null && after.player1Color !== null) {
      return after.player1Color;
    }
    return before.currentPlayer;
  }

  getLegalMoves(state: BanqiFullState): BanqiMove[] {
    return getLegalMoves(state);
  }

  applyMove(state: BanqiFullState, move: BanqiMove): BanqiFullState {
    const legal = this.getLegalMoves(state);
    const isValid = legal.some(
      (m) =>
        m.type === move.type &&
        (m.type === "flip"
          ? m.pos.row === (move as { type: "flip"; pos: { row: number; col: number } }).pos.row &&
            m.pos.col === (move as { type: "flip"; pos: { row: number; col: number } }).pos.col
          : (m as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).from.row ===
              (move as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).from.row &&
            (m as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).from.col ===
              (move as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).from.col &&
            (m as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).to.row ===
              (move as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).to.row &&
            (m as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).to.col ===
              (move as { type: "move"; from: { row: number; col: number }; to: { row: number; col: number } }).to.col)
    );

    if (!isValid) {
      throw new Error("Illegal Banqi move");
    }

    return applyMoveUnchecked(state, move);
  }

  isGameOver(state: BanqiFullState): boolean {
    return isGameOver(state);
  }

  getWinner(state: BanqiFullState): Player | null {
    return getWinner(state);
  }

  serialize(state: BanqiFullState): string {
    return serializeBanqiState(state);
  }

  serializeView(viewState: BanqiViewState): string {
    return JSON.stringify(viewState);
  }

  projectView(state: BanqiFullState, context: GameViewContext): BanqiViewState {
    return projectBanqiView(state, context);
  }

  deserialize(serialized: string): BanqiFullState {
    return deserializeBanqiState(serialized);
  }
}

export function createBanqiEngine(): BanqiEngine {
  return new BanqiEngine();
}
