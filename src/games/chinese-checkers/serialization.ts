/**
 * 跳棋緊湊序列化格式 "CCK1"。
 *
 * CCK1|<holes>|<currentPlayer>|<winner>|<moveNumber>
 *
 * holes 依洞編號排，空 "e"、紅 "r"、黑 "b"，共 121 格。棋子不吃，所以兩邊始終各十子。
 * 勝負依角落重算；寫入的 winner 不符就拒絕。
 */
import { assertPartCount, decodeRequiredInt } from "../shared/compact-fields";
import { HOLE_COUNT } from "./board";
import { getWinner, isGameOver } from "./rules";
import type { CheckersPlayer, CheckersState } from "./types";

const VERSION_TAG = "CCK1";
const FIELD_COUNT = 5;

function playerToCode(player: CheckersPlayer): string {
  return player === "red" ? "r" : "b";
}

function codeToPlayer(code: string, context: string): CheckersPlayer {
  if (code === "r") return "red";
  if (code === "b") return "black";
  throw new Error(`${context}: invalid player code "${code}"`);
}

function winnerToCode(winner: CheckersPlayer | null): string {
  return winner === null ? "-" : playerToCode(winner);
}

function codeToWinner(code: string, context: string): CheckersPlayer | null {
  if (code === "-") return null;
  return codeToPlayer(code, context);
}

export function serializeCheckersState(state: CheckersState): string {
  const holes = state.holes
    .map((cell) => (cell === null ? "e" : playerToCode(cell)))
    .join("");
  return [VERSION_TAG, holes, playerToCode(state.currentPlayer), winnerToCode(state.winner), String(state.moveNumber)].join(
    "|",
  );
}

export function deserializeCheckersState(serialized: string): CheckersState {
  if (typeof serialized !== "string" || serialized.length === 0) {
    throw new Error("Invalid chinese-checkers serialized payload: expected a non-empty string");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) {
    throw new Error(`Unrecognized chinese-checkers serialized format (expected "${VERSION_TAG}|...")`);
  }
  const parts = serialized.split("|");
  assertPartCount(parts, FIELD_COUNT, "Invalid CCK1 payload");
  const [, holesCode, currentCode, winnerCode, moveCode] = parts;
  if (holesCode.length !== HOLE_COUNT) {
    throw new Error(`Invalid CCK1 holes: expected ${HOLE_COUNT} cells, got ${holesCode.length}`);
  }

  const holes: (CheckersPlayer | null)[] = [];
  let red = 0;
  let black = 0;
  for (let i = 0; i < holesCode.length; i += 1) {
    const token = holesCode[i];
    if (token === "e") holes.push(null);
    else if (token === "r") {
      holes.push("red");
      red += 1;
    } else if (token === "b") {
      holes.push("black");
      black += 1;
    } else {
      throw new Error(`Invalid CCK1 hole "${token}" at ${i}`);
    }
  }
  if (red !== 10 || black !== 10) {
    throw new Error(`Invalid CCK1 holes: expected 10 red and 10 black, got ${red} and ${black}`);
  }

  const currentPlayer = codeToPlayer(currentCode, "Invalid CCK1 currentPlayer");
  const claimedWinner = codeToWinner(winnerCode, "Invalid CCK1 winner");
  const moveNumber = decodeRequiredInt(moveCode, "Invalid CCK1 moveNumber");
  if (moveNumber < 1) throw new Error("Invalid CCK1 moveNumber");

  const draft: CheckersState = { holes, currentPlayer, winner: null, moveNumber };
  const over = isGameOver(draft);
  const winner = over ? getWinner(draft) : null;
  if (claimedWinner !== winner) {
    throw new Error(`Invalid CCK1 winner: payload says "${winnerCode}"`);
  }
  return { holes, currentPlayer, winner, moveNumber };
}
