import type { GameEngine } from "../core/game/types";
import { PluginRegistry } from "../core/plugin/registry";
import type { PuzzleEngine } from "../core/puzzle/types";
import { game2048Manifest } from "./2048/manifest";
import { banqiManifest } from "./banqi/manifest";
import { gomokuManifest } from "./gomoku/manifest";
import { chineseCheckersManifest } from "./chinese-checkers/manifest";
import { connect4Manifest } from "./connect4/manifest";
import { jungleManifest } from "./jungle/manifest";
import { memoryManifest } from "./memory/manifest";
import { minesweeperManifest } from "./minesweeper/manifest";
import { reversiManifest } from "./reversi/manifest";
import { sudokuManifest } from "./sudoku/manifest";
import { wordleManifest } from "./wordle/manifest";
import { xiangqiManifest } from "./xiangqi/manifest";

function asEngine<State, Move, ViewState>(
  engine: GameEngine<State, Move, ViewState>,
): GameEngine<unknown, unknown, unknown> {
  return engine as GameEngine<unknown, unknown, unknown>;
}

function asPuzzle<State, Input>(engine: PuzzleEngine<State, Input>): PuzzleEngine<unknown, unknown> {
  return engine as PuzzleEngine<unknown, unknown>;
}

/**
 * 殼層用的插件表。引擎用動態 import，首頁只需要上面的 manifest。
 * 同步的引擎表仍是 createGameRegistry()，給既有的 session 測試用。
 */
export function createPluginRegistry(): PluginRegistry {
  const registry = new PluginRegistry();
  registry.register({
    manifest: xiangqiManifest,
    load: () => import("./xiangqi/engine").then((module) => asEngine(module.createXiangqiEngine())),
  });
  registry.register({
    manifest: gomokuManifest,
    load: () => import("./gomoku/engine").then((module) => asEngine(module.createGomokuEngine())),
  });
  registry.register({
    manifest: banqiManifest,
    load: () => import("./banqi/engine").then((module) => asEngine(module.createBanqiEngine())),
  });
  registry.register({
    manifest: reversiManifest,
    load: () => import("./reversi/engine").then((module) => asEngine(module.createReversiEngine())),
  });
  registry.register({
    manifest: connect4Manifest,
    load: () => import("./connect4/engine").then((module) => asEngine(module.createConnect4Engine())),
  });
  registry.register({
    manifest: chineseCheckersManifest,
    load: () => import("./chinese-checkers/engine").then((module) => asEngine(module.createChineseCheckersEngine())),
  });
  registry.register({
    manifest: jungleManifest,
    load: () => import("./jungle/engine").then((module) => asEngine(module.createJungleEngine())),
  });
  registry.register({
    manifest: game2048Manifest,
    load: () => import("./2048/engine").then((module) => asPuzzle(module.create2048Engine())),
  });
  registry.register({
    manifest: minesweeperManifest,
    load: () => import("./minesweeper/engine").then((module) => asPuzzle(module.createMinesweeperEngine())),
  });
  registry.register({
    manifest: sudokuManifest,
    load: () => import("./sudoku/engine").then((module) => asPuzzle(module.createSudokuEngine())),
  });
  registry.register({
    manifest: memoryManifest,
    load: () => import("./memory/engine").then((module) => asPuzzle(module.createMemoryEngine())),
  });
  registry.register({
    manifest: wordleManifest,
    load: () => import("./wordle/engine").then((module) => asPuzzle(module.createWordleEngine())),
  });
  return registry;
}
