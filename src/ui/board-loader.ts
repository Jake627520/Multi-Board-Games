import type { ComponentType } from "react";
import type { GameId } from "../core/game/types";
import type { BoardProps } from "./board-props";

/**
 * 棋盤是 UI 的事，跟引擎 loader 分開登記。
 * 動態 import 讓進入點不必先載入三款棋的畫面。
 */
export function loadBoard(id: GameId): Promise<ComponentType<BoardProps>> {
  switch (id) {
    case "xiangqi":
      return import("./XiangqiBoard").then((module) => module.XiangqiBoard);
    case "gomoku":
      return import("./components/GomokuBoard").then((module) => module.GomokuBoard);
    case "banqi":
      return import("./components/BanqiBoard").then((module) => module.BanqiBoard);
    case "reversi":
      return import("./components/ReversiBoard").then((module) => module.ReversiBoard);
    case "connect4":
      return import("./components/ConnectFourBoard").then((module) => module.ConnectFourBoard);
    case "chinese-checkers":
      return import("./components/ChineseCheckersBoard").then((module) => module.ChineseCheckersBoard);
    case "jungle":
      return import("./components/JungleBoard").then((module) => module.JungleBoard);
    case "2048":
      return import("./puzzles/Game2048Board").then((module) => module.Game2048Board);
    case "minesweeper":
      return import("./puzzles/MinesweeperBoard").then((module) => module.MinesweeperBoard);
    case "sudoku":
      return import("./puzzles/SudokuBoard").then((module) => module.SudokuBoard);
    case "memory":
      return import("./puzzles/MemoryBoard").then((module) => module.MemoryBoard);
    case "wordle":
      return import("./puzzles/WordleBoard").then((module) => module.WordleBoard);
    case "tetris":
      return import("./arcade/TetrisBoard").then((module) => module.TetrisBoard);
    case "snake":
      return import("./arcade/SnakeBoard").then((module) => module.SnakeBoard);
    case "breakout":
      return import("./arcade/BreakoutBoard").then((module) => module.BreakoutBoard);
    case "pong":
      return import("./arcade/PongBoard").then((module) => module.PongBoard);
    case "chess":
      return import("./components/ChessBoard").then((module) => module.ChessBoard);
    case "go":
      return import("./components/GoBoard").then((module) => module.GoBoard);
    case "junqi":
      return import("./components/JunqiBoard").then((module) => module.JunqiBoard);
    default: {
      const unknownId: never = id;
      return Promise.reject(new Error(`No board registered for ${String(unknownId)}`));
    }
  }
}
