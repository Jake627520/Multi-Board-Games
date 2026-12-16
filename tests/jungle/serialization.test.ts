import { describe, expect, it } from "vitest";
import { createInitialState } from "../../src/games/jungle/board";
import { toJungleNotation } from "../../src/games/jungle/notation";
import { applyMove } from "../../src/games/jungle/rules";
import { deserializeJungleState, serializeJungleState } from "../../src/games/jungle/serialization";

describe("Jungle serialization", () => {
  it("round-trips the opening and a step", () => {
    const opening = createInitialState();
    expect(deserializeJungleState(serializeJungleState(opening))).toEqual(opening);

    const played = applyMove(opening, { from: { row: 0, col: 0 }, to: { row: 1, col: 0 } });
    const raw = serializeJungleState(played);
    expect(raw.startsWith("JNG1|")).toBe(true);
    expect(deserializeJungleState(raw)).toEqual(played);
    expect(serializeJungleState(deserializeJungleState(raw))).toBe(raw);
    expect(toJungleNotation({ from: { row: 0, col: 0 }, to: { row: 1, col: 0 } }, opening.board[0][0])).toBe(
      "虎 0,0-1,0",
    );
  });

  it("rejects a winner the position does not have, and a duplicate animal", () => {
    const opening = serializeJungleState(createInitialState());
    expect(() => deserializeJungleState(opening.replace("|-|", "|b|"))).toThrow(/winner/);

    const duplicated = opening.replace("bT", "bT").replace(/bL/, "bT");
    expect(() => deserializeJungleState(duplicated)).toThrow(/duplicate/);
    expect(() => deserializeJungleState("")).toThrow(/non-empty/);
  });
});
