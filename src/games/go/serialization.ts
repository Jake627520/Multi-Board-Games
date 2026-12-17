import { decodeRequiredInt } from "../shared/compact-fields";
import { boardKey, scorePosition } from "./rules";
import type { GoBoard, GoColor, GoState } from "./types";
import { GO_KOMI, GO_SIZE } from "./types";

const VERSION_TAG = "GO91";
const MAX_LENGTH = 100_000;

function parseBoard(body: string): GoBoard {
  if (body.length !== GO_SIZE * GO_SIZE) throw new Error("Invalid GO91 board");
  const board: (GoColor | null)[][] = [];
  for (let row = 0; row < GO_SIZE; row += 1) {
    const line: (GoColor | null)[] = [];
    for (let col = 0; col < GO_SIZE; col += 1) {
      const token = body[row * GO_SIZE + col];
      if (token === ".") line.push(null);
      else if (token === "b") line.push("black");
      else if (token === "w") line.push("white");
      else throw new Error(`Invalid GO91 cell "${token ?? ""}"`);
    }
    board.push(line);
  }
  return board;
}

export function serializeGoState(state: GoState): string {
  const score = state.score ? `${state.score.black}:${state.score.white}` : "-";
  return [
    VERSION_TAG,
    boardKey(state.board),
    state.currentPlayer === "black" ? "b" : "w",
    String(state.passes),
    state.phase,
    score,
    state.winner === null ? "-" : state.winner === "black" ? "b" : "w",
    String(state.moveNumber),
    state.seen.join(","),
  ].join("|");
}

export function deserializeGoState(serialized: string): GoState {
  if (typeof serialized !== "string" || serialized.length === 0 || serialized.length > MAX_LENGTH) {
    throw new Error("Invalid GO91 payload");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) throw new Error("Unrecognized go serialized format");
  const parts = serialized.split("|");
  if (parts.length !== 9) throw new Error("Invalid GO91 payload");
  const [, body, side, passesCode, phase, scoreCode, winnerCode, moveCode, seenCode] = parts;
  if (side !== "b" && side !== "w") throw new Error("Invalid GO91 side");
  if (phase !== "playing" && phase !== "over") throw new Error("Invalid GO91 phase");
  const board = parseBoard(body ?? "");
  const passes = decodeRequiredInt(passesCode ?? "", "Invalid GO91 passes");
  const moveNumber = decodeRequiredInt(moveCode ?? "", "Invalid GO91 moveNumber");
  if (passes < 0 || passes > 2 || moveNumber < 1 || moveNumber > 400) throw new Error("Invalid GO91 counters");
  const seen = (seenCode ?? "").split(",").filter((item) => item.length > 0);
  if (seen.length === 0 || seen.length > 800 || seen.some((item) => item.length !== GO_SIZE * GO_SIZE)) {
    throw new Error("Invalid GO91 history");
  }
  if (seen[seen.length - 1] !== boardKey(board) && phase === "playing") {
    throw new Error("Invalid GO91 history");
  }
  let score: GoState["score"] = null;
  let winner: GoState["winner"] = null;
  if (phase === "over") {
    const area = scorePosition(board);
    const expectedWinner = area.black > area.white + GO_KOMI ? "black" : "white";
    if (scoreCode !== `${area.black}:${area.white}`) throw new Error("Invalid GO91 score");
    if ((winnerCode === "b" ? "black" : winnerCode === "w" ? "white" : null) !== expectedWinner) {
      throw new Error("Invalid GO91 winner");
    }
    score = { black: area.black, white: area.white, komi: GO_KOMI, winner: expectedWinner };
    winner = expectedWinner;
  } else if (scoreCode !== "-" || winnerCode !== "-") {
    throw new Error("Invalid GO91 score");
  }
  return {
    board,
    currentPlayer: side === "b" ? "black" : "white",
    passes,
    seen,
    phase,
    score,
    winner,
    moveNumber,
  };
}
