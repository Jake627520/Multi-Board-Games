import type { GameEngine, GameId } from "../game/types";
import { toError } from "./errors";
import {
  isImplementedRuntime,
  validateManifest,
  type PluginManifest,
} from "./manifest";
import { adaptEngine, type GameRuntime } from "./runtime";

/**
 * 一筆插件：靜態 manifest，加上「建立這款棋自己的引擎」的 loader。
 * loader 不回傳通用 plugin 物件。runtime 由 registry 依 manifest 包上。
 */
export interface PluginRegistration {
  readonly manifest: PluginManifest;
  readonly load: () => Promise<GameEngine<unknown, unknown, unknown>>;
}

export type PluginLoadState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly runtime: GameRuntime }
  | { readonly status: "failed"; readonly error: Error };

export type PluginLoadOutcome =
  | { readonly ok: true; readonly runtime: GameRuntime }
  | { readonly ok: false; readonly error: Error };

export interface PluginLoadReport {
  readonly id: GameId;
  readonly outcome: PluginLoadOutcome;
}

interface Entry {
  readonly registration: PluginRegistration;
  state: PluginLoadState;
  inflight: Promise<PluginLoadOutcome> | null;
}

/**
 * 插件表。載入失敗只記在該 id 上。
 *
 * 這裡的 try/catch 是同一個執行緒上的錯誤隔離，不是安全沙箱：
 * 它包不住無窮迴圈，也阻止不了一款棋去碰全域狀態或明文存檔。
 */
export class PluginRegistry {
  private readonly entries: Entry[] = [];
  private readonly byId = new Map<GameId, Entry>();

  register(registration: PluginRegistration): void {
    validateManifest(registration.manifest);
    const id = registration.manifest.id;
    if (this.byId.has(id)) {
      throw new Error(`Plugin already registered: ${id}`);
    }
    const entry: Entry = { registration, state: { status: "idle" }, inflight: null };
    this.entries.push(entry);
    this.byId.set(id, entry);
  }

  listManifests(): readonly PluginManifest[] {
    return this.entries.map((entry) => entry.registration.manifest);
  }

  getManifest(id: GameId): PluginManifest | undefined {
    return this.byId.get(id)?.registration.manifest;
  }

  resolve(id: GameId): PluginRegistration | undefined {
    return this.byId.get(id)?.registration;
  }

  getLoadState(id: GameId): PluginLoadState | undefined {
    return this.byId.get(id)?.state;
  }

  load(id: GameId): Promise<PluginLoadOutcome> {
    const entry = this.byId.get(id);
    if (!entry) {
      return Promise.resolve({
        ok: false,
        error: new Error(`Plugin not registered: ${id}`),
      });
    }
    if (entry.state.status === "ready") {
      return Promise.resolve({ ok: true, runtime: entry.state.runtime });
    }
    if (entry.inflight) return entry.inflight;

    entry.state = { status: "loading" };
    const task = this.runLoad(entry)
      .then((outcome) => {
        this.settle(entry, outcome);
        return outcome;
      })
      .catch((error: unknown) => {
        const outcome: PluginLoadOutcome = { ok: false, error: toError(error) };
        this.settle(entry, outcome);
        return outcome;
      });
    entry.inflight = task;
    return task;
  }

  loadAll(): Promise<readonly PluginLoadReport[]> {
    return Promise.all(
      this.entries.map(async (entry) => {
        const id = entry.registration.manifest.id;
        const outcome = await this.load(id);
        return { id, outcome };
      }),
    );
  }

  private settle(entry: Entry, outcome: PluginLoadOutcome): void {
    entry.inflight = null;
    entry.state = outcome.ok
      ? { status: "ready", runtime: outcome.runtime }
      : { status: "failed", error: outcome.error };
  }

  private async runLoad(entry: Entry): Promise<PluginLoadOutcome> {
    const { manifest, load } = entry.registration;
    try {
      if (!isImplementedRuntime(manifest.runtime)) {
        throw new Error(`Runtime "${manifest.runtime}" is not implemented`);
      }
      const engine = await load();
      if (engine == null || typeof engine !== "object" || engine.id !== manifest.id) {
        throw new Error(
          `Plugin "${manifest.id}" loaded an engine with id "${String(engine && typeof engine === "object" ? engine.id : engine)}"`,
        );
      }
      return { ok: true, runtime: adaptEngine(manifest, engine) };
    } catch (error) {
      return { ok: false, error: toError(error) };
    }
  }
}
