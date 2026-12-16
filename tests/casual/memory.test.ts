import { describe, expect, it } from "vitest";
import { createMemoryEngine, MEMORY_SIZES } from "../../src/games/memory/engine";
import { memoryManifest } from "../../src/games/memory/manifest";

const engine = createMemoryEngine();

function finish(seed: number, mode: "solo" | "two") {
  let state = engine.initialize({ seed, mode, size: "intro", now: 1_000 });
  const seen = new Map<string, number>();
  let guard = 0;
  while (!engine.complete(state) && guard < 40) {
    guard += 1;
    if (state.phase === "mismatch") {
      state = engine.input(state, { type: "resolve", now: 1_000 + guard });
      continue;
    }
    const index = state.cards.findIndex((card, cardIndex) => card.face === "down" && !seen.has(`${cardIndex}`));
    const known = [...seen.entries()].find(([, symbolIndex]) => {
      const card = state.cards[symbolIndex];
      return card?.face === "down";
    });
    void known;
    const faceDown = state.cards.findIndex((card) => card.face === "down");
    if (faceDown < 0) break;
    const symbol = state.cards[faceDown]?.symbol ?? "";
    const partner = state.cards.findIndex((card, cardIndex) => card.face === "down" && card.symbol === symbol && cardIndex !== faceDown);
    state = engine.input(state, { type: "flip", index: faceDown, now: 1_000 + guard });
    if (partner >= 0) state = engine.input(state, { type: "flip", index: partner, now: 1_000 + guard });
    else if (index >= 0) state = engine.input(state, { type: "flip", index: index, now: 1_000 + guard });
  }
  return state;
}

describe("Memory Match", () => {
  it("is a casual puzzle with solo and local two-player", () => {
    expect(memoryManifest.category).toBe("casual");
    expect(memoryManifest.runtime).toBe("puzzle");
    expect(memoryManifest.capabilities).toEqual(["singlePlayer", "localMultiplayer", "save", "offline"]);
    expect(MEMORY_SIZES.intro).toEqual({ pairs: 2, cols: 2 });
    expect(MEMORY_SIZES.classic.pairs).toBe(8);
  });

  it("deals pairs, keeps a mismatch open until resolve, and records a solo finish", () => {
    const dealt = engine.initialize({ seed: 5, mode: "solo", size: "intro" });
    expect(dealt.cards).toHaveLength(4);
    const symbols = dealt.cards.map((card) => card.symbol).sort();
    expect(symbols[0]).toBe(symbols[1]);
    expect(new Set(symbols).size).toBe(2);

    const first = engine.input(dealt, { type: "flip", index: 0, now: 10 });
    const secondIndex = dealt.cards.findIndex((card, index) => index !== 0 && card.symbol !== dealt.cards[0]?.symbol);
    const mismatch = engine.input(first, { type: "flip", index: secondIndex, now: 20 });
    expect(mismatch.phase).toBe("mismatch");
    expect(mismatch.moves).toBe(1);
    expect(engine.input(mismatch, { type: "flip", index: secondIndex, now: 21 }).phase).toBe("choose");

    const done = finish(5, "solo");
    expect(engine.complete(done)).toBe(true);
    expect(done.moves).toBe(2);
    expect(done.finishedAt).not.toBeNull();
    expect(done.startedAt).toBe(1001);
    expect(engine.validate(done).message).toContain("步");
  });

  it("lets the player who matched go again and switches after a miss", () => {
    const dealt = engine.initialize({ seed: 9, mode: "two", size: "small" });
    const partner = dealt.cards.findIndex((card, index) => index !== 0 && card.symbol === dealt.cards[0]?.symbol);
    let state = engine.input(dealt, { type: "flip", index: 0, now: 1 });
    state = engine.input(state, { type: "flip", index: partner, now: 2 });
    expect(state.scores[0]).toBe(1);
    expect(state.turn).toBe(0);
    expect(engine.complete(state)).toBe(false);

    const other = state.cards.findIndex((card) => card.face === "down");
    const different = state.cards.findIndex(
      (card, index) => card.face === "down" && index !== other && card.symbol !== state.cards[other]?.symbol,
    );
    state = engine.input(state, { type: "flip", index: other, now: 3 });
    state = engine.input(state, { type: "flip", index: different, now: 4 });
    expect(state.phase).toBe("mismatch");
    expect(state.turn).toBe(0);
    state = engine.input(state, { type: "resolve", now: 5 });
    expect(state.turn).toBe(1);
    expect(engine.deserialize(engine.serialize(state)).turn).toBe(1);
  });
});
