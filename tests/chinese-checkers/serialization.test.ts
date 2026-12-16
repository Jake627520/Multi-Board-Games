import { describe, expect, it } from "vitest";
import { CELLS, RED_GOAL, cellId, createEmptyHoles, createInitialState } from "../../src/games/chinese-checkers/board";
import { toCheckersNotation } from "../../src/games/chinese-checkers/notation";
import { applyMove } from "../../src/games/chinese-checkers/rules";
import { deserializeCheckersState, serializeCheckersState } from "../../src/games/chinese-checkers/serialization";
import type { CheckersState } from "../../src/games/chinese-checkers/types";

describe("Chinese Checkers serialization", () => {
  it("round-trips the opening and a step", () => {
    const opening = createInitialState();
    expect(deserializeCheckersState(serializeCheckersState(opening))).toEqual(opening);

    const from = cellId(13, 0)!;
    const to = cellId(12, 4)!;
    const played = applyMove(opening, { from, to, path: [to] });
    const raw = serializeCheckersState(played);
    expect(raw.startsWith("CCK1|")).toBe(true);
    expect(raw.split("|")[1]).toHaveLength(121);
    expect(deserializeCheckersState(raw)).toEqual(played);
    expect(serializeCheckersState(deserializeCheckersState(raw))).toBe(raw);
    expect(toCheckersNotation({ from, to, path: [to] })).toBe("13,0-12,4");
  });

  it("rejects a winner that the corners do not support, and a short board", () => {
    const opening = serializeCheckersState(createInitialState());
    expect(() => deserializeCheckersState(opening.replace("|-|", "|r|"))).toThrow(/winner/);

    const holes = createEmptyHoles();
    for (const id of RED_GOAL) holes[id] = "red";
    for (const cell of CELLS) {
      if (cell.row === 7) holes[cell.id] = "black";
    }
    const won: CheckersState = { holes, currentPlayer: "black", winner: "red", moveNumber: 12 };
    const payload = serializeCheckersState(won);
    expect(deserializeCheckersState(payload).winner).toBe("red");
    expect(() => deserializeCheckersState(payload.replace("|r|", "|-|"))).toThrow(/winner/);
    expect(() => deserializeCheckersState("CCK1|e|r|-|1")).toThrow(/121/);
  });
});
