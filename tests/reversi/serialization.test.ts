import { describe, expect, it } from "vitest";
import { createInitialState } from "../../src/games/reversi/board";
import { applyMove } from "../../src/games/reversi/rules";
import {
  deserializeReversiState,
  serializeReversiState,
} from "../../src/games/reversi/serialization";
import { toReversiNotation } from "../../src/games/reversi/notation";
import { boardFrom } from "./fixtures";

describe("Reversi serialization and notation", () => {
  it("round-trips the opening, a flipped position, and a finished board", () => {
    const opening = createInitialState();
    const played = applyMove(opening, { type: "place", row: 3, col: 2 });
    const finished = applyMove(
      {
        ...opening,
        board: boardFrom([
          "BWWWWWW.",
          "........",
          "........",
          "........",
          "........",
          "........",
          "........",
          "........",
        ]),
      },
      { type: "place", row: 0, col: 7 },
    );

    for (const state of [opening, played, finished]) {
      const serialized = serializeReversiState(state);
      expect(serialized.startsWith("RVS1|")).toBe(true);
      expect(deserializeReversiState(serialized)).toEqual(state);
      expect(serializeReversiState(deserializeReversiState(serialized))).toBe(serialized);
    }
  });

  it("rejects a payload that claims the wrong winner", () => {
    const opening = createInitialState();
    const serialized = serializeReversiState(opening);
    const lied = serialized.replace("|b|-|", "|b|w|");
    expect(lied).not.toBe(serialized);
    expect(() => deserializeReversiState(lied)).toThrow(/winner/);
  });

  it("notates placements in algebraic coordinates and a pass as 虛手", () => {
    expect(toReversiNotation({ type: "place", row: 3, col: 2 })).toBe("c4");
    expect(toReversiNotation({ type: "place", row: 2, col: 3 })).toBe("d3");
    expect(toReversiNotation({ type: "pass" })).toBe("虛手");
  });
});