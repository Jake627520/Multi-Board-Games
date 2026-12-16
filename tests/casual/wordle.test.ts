import { describe, expect, it } from "vitest";
import {
  answerForDate,
  createWordleEngine,
  scoreGuess,
  WORDLE_ANSWERS,
  WORDLE_GUESSES,
  yesterday,
} from "../../src/games/wordle/engine";
import { wordleManifest } from "../../src/games/wordle/manifest";

const engine = createWordleEngine();

function typeWord(word: string, answer: string) {
  let state = engine.initialize({ mode: "practice", answer, date: "2026-12-16" });
  for (const letter of word) state = engine.input(state, { type: "type", letter });
  return engine.input(state, { type: "submit" });
}

describe("Wordle", () => {
  it("uses an original five-letter list and a daily answer that stays fixed for a date", () => {
    expect(wordleManifest.runtime).toBe("puzzle");
    expect(wordleManifest.category).toBe("casual");
    expect(WORDLE_ANSWERS.length).toBeGreaterThanOrEqual(80);
    for (const word of WORDLE_ANSWERS) {
      expect(word).toMatch(/^[a-z]{5}$/);
      expect(WORDLE_GUESSES.has(word)).toBe(true);
    }
    for (const word of WORDLE_GUESSES) expect(word).toMatch(/^[a-z]{5}$/);
    expect(new Set(WORDLE_ANSWERS).size).toBe(WORDLE_ANSWERS.length);
    expect(answerForDate("2026-12-16")).toBe(answerForDate("2026-12-16"));
    expect(WORDLE_ANSWERS).toContain(answerForDate("2026-01-01"));
    expect(yesterday("2026-03-01")).toBe("2026-02-28");
  });

  it("scores repeated letters without giving the same answer letter two yellows", () => {
    expect(scoreGuess("speed", "erase")).toEqual(["present", "absent", "absent", "present", "present"]);
    expect(scoreGuess("apple", "paper")).toEqual(["present", "present", "correct", "present", "absent"]);
    expect(scoreGuess("abbey", "babes")).toEqual(["present", "present", "correct", "correct", "absent"]);
    expect(scoreGuess("crane", "eerie")).toEqual(["absent", "absent", "present", "absent", "correct"]);
    expect(scoreGuess("kayak", "kayak")).toEqual(["correct", "correct", "correct", "correct", "correct"]);
  });

  it("rejects an unknown word without spending a guess, then wins or loses on the sixth", () => {
    const rejected = typeWord("qqqqq", "apple");
    expect(rejected.guesses).toHaveLength(0);
    expect(engine.validate(rejected).ok).toBe(false);
    expect(rejected.message).toContain("詞表");

    const won = typeWord("apple", "apple");
    expect(won.status).toBe("won");
    expect(engine.complete(won)).toBe(true);
    expect(engine.input(won, { type: "type", letter: "a" })).toBe(won);

    let lost = engine.initialize({ answer: "apple", mode: "practice" });
    for (let guess = 0; guess < 6; guess += 1) {
      for (const letter of "berry") lost = engine.input(lost, { type: "type", letter });
      lost = engine.input(lost, { type: "submit" });
    }
    expect(lost.status).toBe("lost");
    expect(lost.guesses).toHaveLength(6);
    expect(engine.validate(lost).ok).toBe(false);
    expect(engine.deserialize(engine.serialize(lost)).answer).toBe("apple");
  });

  it("keeps one daily puzzle for a date and a different practice word for a seed", () => {
    const daily = engine.initialize({ mode: "daily", date: "2026-12-16" });
    expect(daily.answer).toBe(answerForDate("2026-12-16"));
    expect(engine.initialize({ mode: "daily", date: "2026-12-16" }).answer).toBe(daily.answer);
    const practice = engine.initialize({ mode: "practice", seed: 4, date: "2026-12-16" });
    expect(practice.mode).toBe("practice");
    expect(practice.answer).toBe(engine.initialize({ mode: "practice", seed: 4 }).answer);
  });
});
