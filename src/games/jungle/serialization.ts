/**
 * 鬥獸棋緊湊序列化格式 "JNG1"。
 *
 * JNG1|<board>|<currentPlayer>|<winner>|<moveNumber>
 *
 * 棋盤 9 列 7 欄。棋子兩碼：陣營 b/r + 獸 R/C/D/W/P/T/L/E。
 * 每方每種獸最多一隻。勝負依獸穴與有無合法步重算，寫入不符就拒絕。
 */
import { decodeBoard, encodeBoard } from "../shared/board-fen";
import { assertPartCount, decodeRequiredInt } from "../shared/compact-fields";
import { COLS, ROWS } from "./board";
import { getWinner, isGameOver } from "./rules";
import type { JungleAnimal, JunglePiece, JunglePlayer, JungleState } from "./types";

const VERSION_TAG = "JNG1";
const FIELD_COUNT = 5;

const ANIMAL_BY_CODE: Record<string, JungleAnimal> = {
  R: "rat",
  C: "cat",
  D: "dog",
  W: "wolf",
  P: "leopard",
  T: "tiger",
  L: "lion",
  E: "elephant",
};

const CODE_BY_ANIMAL: Record<JungleAnimal, string> = {
  rat: "R",
  cat: "C",
  dog: "D",
  wolf: "W",
  leopard: "P",
  tiger: "T",
  lion: "L",
  elephant: "E",
};

function playerToCode(player: JunglePlayer): string {
  return player === "black" ? "b" : "r";
}

function codeToPlayer(code: string, context: string): JunglePlayer {
  if (code === "b") return "black";
  if (code === "r") return "red";
  throw new Error(`${context}: invalid player code "${code}"`);
}

function pieceToCode(piece: JunglePiece): string {
  return `${playerToCode(piece.player)}${CODE_BY_ANIMAL[piece.animal]}`;
}

function winnerToCode(winner: JunglePlayer | null): string {
  return winner === null ? "-" : playerToCode(winner);
}

export function serializeJungleState(state: JungleState): string {
  const rows = state.board.map((row) => row.map((cell) => (cell === null ? null : pieceToCode(cell))));
  return [VERSION_TAG, encodeBoard(rows), playerToCode(state.currentPlayer), winnerToCode(state.winner), String(state.moveNumber)].join(
    "|",
  );
}

export function deserializeJungleState(serialized: string): JungleState {
  if (typeof serialized !== "string" || serialized.length === 0) {
    throw new Error("Invalid jungle serialized payload: expected a non-empty string");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) {
    throw new Error(`Unrecognized jungle serialized format (expected "${VERSION_TAG}|...")`);
  }
  const parts = serialized.split("|");
  assertPartCount(parts, FIELD_COUNT, "Invalid JNG1 payload");
  const [, fen, currentCode, winnerCode, moveCode] = parts;

  const seen = new Set<string>();
  const board = decodeBoard(fen, ROWS, COLS, (token, r, c) => {
    if (token.length !== 2) throw new Error(`Invalid JNG1 piece "${token}" at (${r},${c})`);
    const playerCode = token[0];
    const animalCode = token[1];
    const player = codeToPlayer(playerCode, `Invalid JNG1 piece at (${r},${c})`);
    const animal = ANIMAL_BY_CODE[animalCode];
    if (!animal) throw new Error(`Invalid JNG1 animal "${token}" at (${r},${c})`);
    const key = `${player}:${animal}`;
    if (seen.has(key)) throw new Error(`Invalid JNG1 duplicate ${key}`);
    seen.add(key);
    return { player, animal };
  });

  const currentPlayer = codeToPlayer(currentCode, "Invalid JNG1 currentPlayer");
  const claimedWinner = winnerCode === "-" ? null : codeToPlayer(winnerCode, "Invalid JNG1 winner");
  const moveNumber = decodeRequiredInt(moveCode, "Invalid JNG1 moveNumber");
  if (moveNumber < 1) throw new Error("Invalid JNG1 moveNumber");

  const draft: JungleState = { board, currentPlayer, winner: null, moveNumber };
  const over = isGameOver(draft);
  const winner = over ? getWinner(draft) : null;
  if (claimedWinner !== winner) {
    throw new Error(`Invalid JNG1 winner: payload says "${winnerCode}"`);
  }
  return { board, currentPlayer, winner, moveNumber };
}
