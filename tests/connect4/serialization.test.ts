import { describe, expect, it } from "vitest";
import { createInitialState } from "../../src/games/connect4/board";
import { toConnect4Notation } from "../../src/games/connect4/notation";
import { applyMove } from "../../src/games/connect4/rules";
import { deserializeConnect4State, serializeConnect4State } from "../../src/games/connect4/serialization";

describe("Connect Four serialization", () => {
  it("round-trips the opening and a stacked position", () => {
    const opening = createInitialState();
    expect(deserializeConnect4State(serializeConnect4State(opening))).toEqual(opening);

    const played = applyMove(applyMove(opening, { row: 5, col: 3 }), { row: 4, col: 3 });
    const raw = serializeConnect4State(played);
    expect(raw.startsWith("CF41|")).toBe(true);
    expect(deserializeConnect4State(raw)).toEqual(played);
    expect(serializeConnect4State(deserializeConnect4State(raw))).toBe(raw);
    expect(toConnect4Notation({ row: 5, col: 3 })).toBe("d");
  });

  it("rejects a winner or draw flag that disagrees with the board", () => {
    const opening = serializeConnect4State(createInitialState());
    const lied = opening.replace("|-|0|", "|r|0|");
    expect(() => deserializeConnect4State(lied)).toThrow(/winner/);

    const won = applyMove(
      {
        ...createInitialState(),
        board: createInitialState().board.map((row, index) =>
          index === 5 ? ["red", "red", "red", null, null, null, null] : [...row],
        ),
      },
      { row: 5, col: 3 },
    );
    const payload = serializeConnect4State(won);
    expect(() => deserializeConnect4State(payload.replace("|r|0|", "|-|0|"))).toThrow(/winner/);
    expect(() => deserializeConnect4State(payload.replace("|0|", "|1|"))).toThrow(/isDraw/);
  });

  it("rejects an empty payload and a foreign tag", () => {
    expect(() => deserializeConnect4State("")).toThrow(/non-empty/);
    expect(() => deserializeConnect4State("RVS1|nope")).toThrow(/CF41/);
  });
});
