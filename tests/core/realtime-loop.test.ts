import { describe, expect, it } from "vitest";
import { MAX_CATCHUP_STEPS, advanceRealtime } from "../../src/core/realtime/loop";
import type { RealtimeEngine } from "../../src/core/realtime/types";
import { adaptRealtime } from "../../src/core/plugin/runtime";
import { xiangqiManifest } from "../../src/games/xiangqi/manifest";
import { createPongEngine, PONG_IDLE, type PongFrame, type PongInput, type PongState } from "../../src/games/pong/engine";
import { pongManifest } from "../../src/games/pong/manifest";

interface Counter {
  readonly n: number;
  readonly phase: "playing" | "paused";
}

function counterEngine(): RealtimeEngine<Counter, { readonly kind: "held" }, Counter> {
  return {
    id: "pong",
    name: "counter",
    stepMs: 16,
    initialize: () => ({ n: 0, phase: "playing" }),
    input: (state) => state,
    update: (state) => ({ ...state, n: state.n + 1 }),
    render: (state) => state,
    pause: (state, paused) => ({ ...state, phase: paused ? "paused" : "playing" }),
    suspended: (state) => state.phase !== "playing",
    serialize: (state) => JSON.stringify(state),
    deserialize: (raw) => JSON.parse(raw) as Counter,
  };
}

describe("realtime loop", () => {
  it("accumulates time and steps on a fixed interval", () => {
    const engine = counterEngine();
    const first = advanceRealtime(engine, { state: engine.initialize(), accumulatorMs: 0 }, 10, { kind: "held" });
    expect(first.state.n).toBe(0);
    expect(first.accumulatorMs).toBe(10);
    const second = advanceRealtime(engine, first, 10, { kind: "held" });
    expect(second.state.n).toBe(1);
    expect(second.accumulatorMs).toBe(4);
  });

  it("caps a long hitch so the simulation cannot run away", () => {
    const engine = counterEngine();
    const clock = advanceRealtime(engine, { state: engine.initialize(), accumulatorMs: 0 }, 10_000, { kind: "held" });
    expect(clock.state.n).toBe(MAX_CATCHUP_STEPS);
    expect(clock.accumulatorMs).toBe(0);
  });

  it("drops elapsed time while paused and does not fast-forward on resume", () => {
    const engine = counterEngine();
    const runtime = adaptRealtime<Counter, { readonly kind: "held" }, Counter>(
      { ...xiangqiManifest, id: "pong", runtime: "realtime" },
      engine,
    );
    let clock = { state: engine.initialize(), accumulatorMs: 10 };
    clock = runtime.pause(clock);
    expect(clock.state.phase).toBe("paused");
    expect(clock.accumulatorMs).toBe(0);
    clock = runtime.advance(clock, 10_000, { kind: "held" });
    expect(clock.state.n).toBe(0);
    clock = runtime.resume(clock);
    clock = runtime.advance(clock, 10, { kind: "held" });
    expect(clock.state.n).toBe(0);
    expect(clock.accumulatorMs).toBe(10);
  });

  it("lets an optional AI replace held controls before update", () => {
    const pong = createPongEngine();
    const runtime = adaptRealtime<PongState, PongInput, PongFrame>(pongManifest, pong);
    let clock = {
      state: pong.input(pong.initialize({ seed: 2, mode: "pve" }), { kind: "launch" }),
      accumulatorMs: 0,
    };
    const started = clock.state.right.y;
    clock = {
      state: pong.deserialize(
        JSON.stringify({
          ...JSON.parse(pong.serialize(clock.state)),
          ball: { ...clock.state.ball, x: 250, y: 20, vx: 40, vy: 0 },
        }),
      ),
      accumulatorMs: 0,
    };
    expect(pong.ai?.(clock.state, PONG_IDLE).kind === "held" && pong.ai(clock.state, PONG_IDLE)).toMatchObject({ right: -1 });
    for (let i = 0; i < 20; i += 1) clock = runtime.advance(clock, pong.stepMs, PONG_IDLE);
    expect(clock.state.right.y).toBeLessThan(started);
  });
});
