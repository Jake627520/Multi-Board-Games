import type { PuzzleEngine, PuzzleValidation } from "../../core/puzzle/types";
import { hashSeed } from "../../core/puzzle/random";
import { wordleManifest } from "./manifest";
import { WORDLE_ANSWERS, WORDLE_GUESSES } from "./words";

export type LetterMark = "correct" | "present" | "absent";

export interface WordleState {
  readonly mode: "daily" | "practice";
  readonly date: string;
  readonly answer: string;
  readonly guesses: readonly string[];
  readonly marks: readonly (readonly LetterMark[])[];
  readonly current: string;
  readonly status: "playing" | "won" | "lost";
  readonly message: string;
}

export type WordleInput =
  | { readonly type: "type"; readonly letter: string }
  | { readonly type: "backspace" }
  | { readonly type: "submit" };

const GUESSES = 6;

export function localDate(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function answerForDate(date: string): string {
  const index = hashSeed(`daily:${date}`) % WORDLE_ANSWERS.length;
  return WORDLE_ANSWERS[index] ?? WORDLE_ANSWERS[0] ?? "crane";
}

export function answerForSeed(seed: number): string {
  const index = (seed >>> 0) % WORDLE_ANSWERS.length;
  return WORDLE_ANSWERS[index] ?? WORDLE_ANSWERS[0] ?? "crane";
}

/** Two-pass Wordle marks. Greens consume a letter before yellows are assigned left to right. */
export function scoreGuess(answer: string, guess: string): LetterMark[] {
  const marks: LetterMark[] = Array<LetterMark>(guess.length).fill("absent");
  const remaining = new Map<string, number>();
  for (let index = 0; index < guess.length; index += 1) {
    if (guess[index] === answer[index]) marks[index] = "correct";
    else remaining.set(answer[index] ?? "", (remaining.get(answer[index] ?? "") ?? 0) + 1);
  }
  for (let index = 0; index < guess.length; index += 1) {
    if (marks[index] === "correct") continue;
    const letter = guess[index] ?? "";
    const left = remaining.get(letter) ?? 0;
    if (left > 0) {
      marks[index] = "present";
      remaining.set(letter, left - 1);
    }
  }
  return marks;
}

export function yesterday(date: string): string {
  const [year, month, day] = date.split("-").map((part) => Number(part));
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() - 1);
  return utc.toISOString().slice(0, 10);
}

interface WordleOptions {
  readonly mode?: "daily" | "practice";
  readonly date?: string;
  readonly seed?: number;
  readonly answer?: string;
}

function readOptions(options: unknown): WordleOptions {
  if (typeof options !== "object" || options === null) return {};
  return options as WordleOptions;
}

function fresh(options: WordleOptions): WordleState {
  const mode = options.mode === "practice" ? "practice" : "daily";
  const date = options.date ?? localDate();
  const answer = (options.answer ?? (mode === "practice" ? answerForSeed(options.seed ?? 1) : answerForDate(date))).toLowerCase();
  return {
    mode,
    date,
    answer,
    guesses: [],
    marks: [],
    current: "",
    status: "playing",
    message: mode === "daily" ? `今日 ${date}` : "練習",
  };
}

function acceptable(word: string, answer: string): boolean {
  return word === answer || WORDLE_GUESSES.has(word);
}

export function createWordleEngine(): PuzzleEngine<WordleState, WordleInput> {
  return {
    id: wordleManifest.id,
    name: wordleManifest.name,
    initialize(options) {
      return fresh(readOptions(options));
    },
    input(state, input) {
      if (state.status !== "playing") return state;
      if (input.type === "backspace") {
        if (state.current.length === 0) return state;
        return { ...state, current: state.current.slice(0, -1), message: "" };
      }
      if (input.type === "type") {
        const letter = input.letter.toLowerCase();
        if (!/^[a-z]$/.test(letter) || state.current.length >= 5) return state;
        return { ...state, current: state.current + letter, message: "" };
      }
      if (state.current.length !== 5) return { ...state, message: "需要五個字母。" };
      if (!acceptable(state.current, state.answer)) return { ...state, message: "不在詞表中。" };
      const marks = scoreGuess(state.answer, state.current);
      const guesses = [...state.guesses, state.current];
      const won = state.current === state.answer;
      const lost = !won && guesses.length >= GUESSES;
      return {
        ...state,
        guesses,
        marks: [...state.marks, marks],
        current: "",
        status: won ? "won" : lost ? "lost" : "playing",
        message: won ? "猜中了。" : lost ? `今日答案是 ${state.answer.toUpperCase()}。` : "",
      };
    },
    validate(state): PuzzleValidation {
      if (state.status === "won") return { ok: true, message: state.message };
      if (state.status === "lost") return { ok: false, message: state.message };
      if (state.message === "不在詞表中。" || state.message === "需要五個字母。") {
        return { ok: false, message: state.message };
      }
      return { ok: true, message: state.message || undefined };
    },
    complete(state) {
      return state.status === "won" || state.status === "lost";
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid Wordle save");
      const state = parsed as Partial<WordleState>;
      if (typeof state.answer !== "string" || state.answer.length !== 5 || !Array.isArray(state.guesses)) {
        throw new Error("Invalid Wordle save");
      }
      return state as WordleState;
    },
  };
}

export { WORDLE_ANSWERS, WORDLE_GUESSES };
