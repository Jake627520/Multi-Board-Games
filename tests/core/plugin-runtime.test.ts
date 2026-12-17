import { describe, expect, it } from "vitest";
import type { GameEngine, GameViewContext } from "../../src/core/game/types";
import { GameSession } from "../../src/core/game/session";
import { adaptEngine, adaptPuzzle, adaptRealtime } from "../../src/core/plugin/runtime";
import type { RealtimeEngine } from "../../src/core/realtime/types";
import type { PuzzleEngine } from "../../src/core/puzzle/types";
import { createBanqiEngine } from "../../src/games/banqi/engine";
import { banqiManifest } from "../../src/games/banqi/manifest";
import type { BanqiFullState, BanqiMove, BanqiViewState } from "../../src/games/banqi/types";
import { createGomokuEngine } from "../../src/games/gomoku/engine";
import { gomokuManifest } from "../../src/games/gomoku/manifest";
import { createXiangqiEngine } from "../../src/games/xiangqi/engine";
import { xiangqiManifest } from "../../src/games/xiangqi/manifest";

const spectator: GameViewContext = { role: "spectator", player: null };

describe("Runtime adapters", () => {
  it("wraps the xiangqi engine as turn-based without adding an observe method", () => {
    const engine = createXiangqiEngine();
    const runtime = adaptEngine(xiangqiManifest, engine);
    expect(runtime.kind).toBe("turn-based");
    expect(runtime.engine).toBe(engine);
    expect("observe" in runtime).toBe(false);

    const session = new GameSession(runtime.engine);
    session.move({ from: { row: 7, col: 1 }, to: { row: 7, col: 4 } });
    expect(session.getCurrentPlayer()).toBe("black");
    session.undo();
    expect(session.getHistory()).toHaveLength(0);
  });

  it("wraps the gomoku engine as turn-based and still undoes a move", () => {
    const runtime = adaptEngine(gomokuManifest, createGomokuEngine());
    expect(runtime.kind).toBe("turn-based");
    const session = new GameSession(runtime.engine);
    session.move({ row: 7, col: 7 });
    expect(session.getCurrentPlayer()).toBe("white");
    const undone = session.undo();
    expect(undone.board[7]?.[7]).toBeNull();
  });

  it("hides face-down banqi identities and refuses to return the authoritative state", () => {
    const engine = createBanqiEngine();
    const runtime = adaptEngine(banqiManifest, engine);
    expect(runtime.kind).toBe("hidden-info");
    if (runtime.kind !== "hidden-info") return;

    const state = engine.createInitialState();
    const view = runtime.observe(state, spectator);
    expect(view).not.toBe(state);
    expect(view.board).toHaveLength(4);
    for (const [rowIndex, row] of view.board.entries()) {
      expect(row).toHaveLength(8);
      for (const [colIndex, piece] of row.entries()) {
        expect(piece).toEqual({ id: `hidden-${rowIndex}-${colIndex}`, isRevealed: false });
        expect(piece !== null && "player" in piece).toBe(false);
        expect(piece !== null && "type" in piece).toBe(false);
        expect(piece !== null && "rank" in piece).toBe(false);
      }
    }
    expect(JSON.stringify(view)).not.toContain('"type"');
    expect(
      state.board.flat().every((piece) => piece !== null && piece.isRevealed === false && piece.type !== undefined),
    ).toBe(true);

    const leaking = {
      id: "banqi" as const,
      projectView: (full: BanqiFullState) => full as unknown as BanqiViewState,
    } as unknown as GameEngine<BanqiFullState, BanqiMove, BanqiViewState>;
    const leaked = adaptEngine(banqiManifest, leaking);
    if (leaked.kind !== "hidden-info") throw new Error("expected hidden-info");
    expect(() => leaked.observe(state, spectator)).toThrow(/authoritative state/);
  });

  it("wraps a puzzle engine without asking for board-game methods", () => {
    const puzzle: PuzzleEngine<{ n: number }, number> = {
      id: "2048",
      name: "2048",
      initialize: () => ({ n: 0 }),
      input: (state, input) => ({ n: state.n + input }),
      validate: (state) => ({ ok: state.n >= 0 }),
      complete: (state) => state.n >= 3,
      serialize: (state) => JSON.stringify(state),
      deserialize: (raw) => JSON.parse(raw) as { n: number },
    };
    const runtime = adaptPuzzle({ ...xiangqiManifest, id: "2048", runtime: "puzzle" }, puzzle);
    expect(runtime.kind).toBe("puzzle");
    expect(runtime.engine).toBe(puzzle);
    expect("getLegalMoves" in runtime.engine).toBe(false);
    const started = runtime.engine.initialize();
    const next = runtime.engine.input(started, 3);
    expect(runtime.engine.complete(next)).toBe(true);
    expect(() => adaptPuzzle(xiangqiManifest, puzzle)).toThrow(/not a puzzle runtime/);
    expect(() => adaptPuzzle({ ...xiangqiManifest, id: "2048", runtime: "puzzle" }, createXiangqiEngine())).toThrow(
      /did not provide a puzzle engine/,
    );
  });

  it("does not wrap a board engine as puzzle or realtime", () => {
    const engine = createXiangqiEngine();
    expect(() => adaptEngine({ ...xiangqiManifest, runtime: "puzzle" }, engine)).toThrow(
      'Runtime "puzzle" does not use the board adapter',
    );
    expect(() => adaptEngine({ ...xiangqiManifest, runtime: "realtime" }, engine)).toThrow(
      'Runtime "realtime" does not use the board adapter',
    );
  });

  it("wraps a realtime engine and refuses a board engine", () => {
    const realtime = {
      id: "pong" as const,
      name: "乒乓球",
      stepMs: 16,
      initialize: () => ({ n: 0 }),
      input: (state: { n: number }) => state,
      update: (state: { n: number }) => ({ n: state.n + 1 }),
      render: (state: { n: number }) => state,
      pause: (state: { n: number }, _paused: boolean) => state,
      suspended: () => false,
      serialize: () => "{}",
      deserialize: () => ({ n: 0 }),
    } satisfies RealtimeEngine<{ n: number }, undefined, { n: number }>;
    const runtime = adaptRealtime<{ n: number }, undefined, { n: number }>(
      { ...xiangqiManifest, id: "pong", runtime: "realtime" },
      realtime,
    );
    expect(runtime.kind).toBe("realtime");
    expect(runtime.engine).toBe(realtime);
    const stepped = runtime.advance({ state: realtime.initialize(), accumulatorMs: 0 }, 16, undefined);
    expect(stepped.state.n).toBe(1);
    expect(runtime.pause({ state: stepped.state, accumulatorMs: 4 }).accumulatorMs).toBe(0);
    expect(() => adaptRealtime(xiangqiManifest, realtime)).toThrow(/not a realtime runtime/);
    expect(() =>
      adaptRealtime({ ...xiangqiManifest, id: "pong", runtime: "realtime" }, createXiangqiEngine() as never),
    ).toThrow(
      /did not provide a realtime engine/,
    );
  });
});
