import type { ComponentType } from "react";
import type { GameId } from "../core/game/types";
import type { PluginRegistry } from "../core/plugin/registry";
import type { GameRuntime } from "../core/plugin/runtime";
import type { BoardProps } from "./board-props";
import { loadBoard } from "./board-loader";

export type PlayableGame =
  | {
      readonly ok: true;
      readonly runtime: GameRuntime;
      readonly Board: ComponentType<BoardProps>;
    }
  | { readonly ok: false; readonly error: Error };

/**
 * 殼層進入一款棋：runtime 與棋盤都要成功，才把棋盤交出去。
 * 任一失敗都變成這款棋自己的錯誤，函式本身不丟出。
 */
export async function loadPlayableGame(
  id: GameId,
  registry: PluginRegistry,
  boards: (gameId: GameId) => Promise<ComponentType<BoardProps>> = loadBoard,
): Promise<PlayableGame> {
  const [pluginResult, boardResult] = await Promise.all([
    registry.load(id),
    boards(id).then(
      (Board) => ({ ok: true as const, Board }),
      (error: unknown) => ({
        ok: false as const,
        error: error instanceof Error ? error : new Error("Unknown plugin load error"),
      }),
    ),
  ]);

  if (!pluginResult.ok) return pluginResult;
  if (!boardResult.ok) return { ok: false, error: boardResult.error };

  const manifest = registry.getManifest(id);
  if (!manifest) {
    return { ok: false, error: new Error(`Plugin not registered: ${id}`) };
  }
  if (pluginResult.runtime.engine.id !== id || pluginResult.runtime.kind !== manifest.runtime) {
    return {
      ok: false,
      error: new Error(`Plugin "${id}" loaded a runtime that does not match its manifest`),
    };
  }

  return { ok: true, runtime: pluginResult.runtime, Board: boardResult.Board };
}
