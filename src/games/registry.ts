import { GameRegistry } from "../core/game/registry";
import { createXiangqiEngine } from "./xiangqi/engine";
import { createGomokuEngine } from "./gomoku/engine";
import { createBanqiEngine } from "./banqi/engine";
import { createReversiEngine } from "./reversi/engine";
import { createConnect4Engine } from "./connect4/engine";
import { createChineseCheckersEngine } from "./chinese-checkers/engine";
import { createJungleEngine } from "./jungle/engine";
import { createChessEngine } from "./chess/engine";
import { createGoEngine } from "./go/engine";
import { createJunqiEngine } from "./junqi/engine";

/**
 * 同步建立已註冊棋種的引擎。殼層發現插件請用 createPluginRegistry()，
 * 那邊才有 manifest、runtime 與可隔離的載入失敗。
 */
export function createGameRegistry(): GameRegistry {
  const registry = new GameRegistry();
  registry.register(createXiangqiEngine());
  registry.register(createGomokuEngine());
  registry.register(createBanqiEngine());
  registry.register(createReversiEngine());
  registry.register(createConnect4Engine());
  registry.register(createChineseCheckersEngine());
  registry.register(createJungleEngine());
  registry.register(createChessEngine());
  registry.register(createGoEngine());
  registry.register(createJunqiEngine());
  return registry;
}