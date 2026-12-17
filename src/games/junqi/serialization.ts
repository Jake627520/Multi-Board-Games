import { decodeRequiredInt } from "../shared/compact-fields";
import type { JunqiPiece, JunqiPlayer, JunqiRank, JunqiState } from "./types";
import { CODE_RANK, JUNQI_COLS, JUNQI_ROWS, RANK_CODE } from "./types";

const VERSION_TAG = "JQ41";
const MAX_LENGTH = 100_000;
const EXPECTED: Record<JunqiRank, number> = {
  commander: 1,
  general: 1,
  "major-general": 2,
  brigadier: 2,
  colonel: 2,
  major: 2,
  captain: 3,
  lieutenant: 3,
  engineer: 3,
  bomb: 2,
  mine: 3,
  flag: 1,
};

function encodePiece(piece: JunqiPiece): string {
  return `${piece.id}:${RANK_CODE[piece.rank]}:${piece.revealed ? "1" : "0"}`;
}

function decodePiece(token: string, owner: JunqiPlayer): JunqiPiece {
  const [id, code, revealed] = token.split(":");
  const rank = CODE_RANK[code ?? ""];
  if (!id || !rank || (revealed !== "0" && revealed !== "1")) throw new Error("Invalid JQ41 piece");
  if (!new RegExp(`^${owner[0]}\\d{1,2}$`).test(id)) throw new Error("Invalid JQ41 piece id");
  if (id[0] !== owner[0]) throw new Error("Invalid JQ41 piece owner");
  return { id, owner, rank, revealed: revealed === "1" };
}

function encodeBoard(state: JunqiState): string {
  const cells: string[] = [];
  for (const row of state.board) {
    for (const piece of row) cells.push(piece ? encodePiece(piece) : ".");
  }
  return cells.join(",");
}

export function serializeJunqiState(state: JunqiState): string {
  return [
    VERSION_TAG,
    state.phase,
    state.currentPlayer,
    state.winner ?? "-",
    state.reason ?? "-",
    String(state.moveNumber),
    state.history.join("~").replaceAll(" ", "_"),
    encodeBoard(state),
    state.pool.red.map(encodePiece).join(",") || "-",
    state.pool.black.map(encodePiece).join(",") || "-",
  ].join("|");
}

function parseSide(token: string | undefined, label: string): JunqiPlayer {
  if (token !== "red" && token !== "black") throw new Error(`Invalid JQ41 ${label}`);
  return token;
}

export function deserializeJunqiState(serialized: string): JunqiState {
  if (typeof serialized !== "string" || serialized.length === 0 || serialized.length > MAX_LENGTH) {
    throw new Error("Invalid JQ41 payload");
  }
  if (!serialized.startsWith(`${VERSION_TAG}|`)) throw new Error("Unrecognized junqi serialized format");
  const parts = serialized.split("|");
  if (parts.length !== 10) throw new Error("Invalid JQ41 payload");
  const [, phase, playerCode, winnerCode, reasonCode, moveCode, historyCode, boardCode, redPool, blackPool] = parts;
  if (phase !== "deploy-red" && phase !== "deploy-black" && phase !== "play" && phase !== "over") {
    throw new Error("Invalid JQ41 phase");
  }
  const currentPlayer = parseSide(playerCode, "player");
  const winner = winnerCode === "-" ? null : parseSide(winnerCode, "winner");
  const reason = reasonCode === "-" ? null : reasonCode === "flag" || reasonCode === "nomove" || reasonCode === "repetition" ? reasonCode : null;
  if (reasonCode !== "-" && reason === null) throw new Error("Invalid JQ41 reason");
  const moveNumber = decodeRequiredInt(moveCode ?? "", "Invalid JQ41 moveNumber");
  if (moveNumber < 1 || moveNumber > 5000) throw new Error("Invalid JQ41 moveNumber");
  const cells = (boardCode ?? "").split(",");
  if (cells.length !== JUNQI_ROWS * JUNQI_COLS) throw new Error("Invalid JQ41 board");
  const board: (JunqiPiece | null)[][] = [];
  const seen = new Set<string>();
  const counts: Record<JunqiPlayer, Record<string, number>> = { red: {}, black: {} };
  const take = (piece: JunqiPiece) => {
    if (seen.has(piece.id)) throw new Error("Invalid JQ41 duplicate");
    seen.add(piece.id);
    counts[piece.owner][piece.rank] = (counts[piece.owner][piece.rank] ?? 0) + 1;
  };
  for (let row = 0; row < JUNQI_ROWS; row += 1) {
    const line: (JunqiPiece | null)[] = [];
    for (let col = 0; col < JUNQI_COLS; col += 1) {
      const token = cells[row * JUNQI_COLS + col] ?? "";
      if (token === ".") {
        line.push(null);
        continue;
      }
      const owner: JunqiPlayer = token.startsWith("r") ? "red" : token.startsWith("b") ? "black" : "red";
      if (!token.startsWith("r") && !token.startsWith("b")) throw new Error("Invalid JQ41 cell");
      const piece = decodePiece(token, owner);
      take(piece);
      line.push(piece);
    }
    board.push(line);
  }
  const pool = {
    red: redPool === "-" || redPool === "" ? [] : (redPool ?? "").split(",").map((token) => decodePiece(token, "red")),
    black: blackPool === "-" || blackPool === "" ? [] : (blackPool ?? "").split(",").map((token) => decodePiece(token, "black")),
  };
  for (const piece of [...pool.red, ...pool.black]) take(piece);
  for (const owner of ["red", "black"] as const) {
    for (const [rank, count] of Object.entries(EXPECTED)) {
      if ((counts[owner][rank] ?? 0) !== count) throw new Error(`Invalid JQ41 ${owner} ${rank}`);
    }
  }
  const history = historyCode && historyCode !== "-" ? historyCode.split("~").map((item) => item.replaceAll("_", " ")) : [];
  if (history.length > 2000) throw new Error("Invalid JQ41 history");
  return { phase, board, pool, currentPlayer, winner, reason, moveNumber, history };
}
