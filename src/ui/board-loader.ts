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
    default: {
      const unknownId: never = id;
      return Promise.reject(new Error(`No board registered for ${String(unknownId)}`));
    }
  }
}
