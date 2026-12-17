import type { GameEngine, GameId } from "./types";

/**
 * 同步引擎表。契約保持 register / get / list。
 * 首頁與載入生命週期走 PluginRegistry；這裡不負責 runtime，也不改既有行為。
 */
export class GameRegistry {
  private readonly engines = new Map<GameId, GameEngine<unknown, unknown>>();

  register<State, Move, View = State>(engine: GameEngine<State, Move, View>): void {
    if (this.engines.has(engine.id)) {
      throw new Error(`Game engine already registered: ${engine.id}`);
    }
    this.engines.set(engine.id, engine as GameEngine<unknown, unknown>);
  }

  get(id: GameId) {
    return this.engines.get(id);
  }

  list() {
    return [...this.engines.values()];
  }
}