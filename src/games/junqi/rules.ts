/**
 * 兩人陸戰棋（軍棋）規則，見 openspec/specs/junqi/spec.md。
 * 佈陣完成前雙方都看不到對方的棋。對局中未交戰的棋，階級只給它的主人。
 * 走法是否合法不依賴對方未翻開的階級，所以合法着列表不會洩漏暗子。
 */
import { createSeededRng } from "../../core/ai/random";
import type { Position } from "../../core/game/types";
import {
  deploymentSquares,
  hasRailway,
  isCamp,
  isFrontRow,
  isHeadquarters,
  isHome,
  isMineRow,
  railwayNeighbors,
  roadNeighbors,
} from "./board";
import type { JunqiMove, JunqiPiece, JunqiPlayer, JunqiRank, JunqiState, JunqiViewState } from "./types";
import { JUNQI_COLS, JUNQI_ROWS, RANK_CODE, RANK_STRENGTH } from "./types";
import type { GameViewContext } from "../../core/game/types";

const SETUP: readonly { rank: JunqiRank; count: number }[] = [
  { rank: "commander", count: 1 },
  { rank: "general", count: 1 },
  { rank: "major-general", count: 2 },
  { rank: "brigadier", count: 2 },
  { rank: "colonel", count: 2 },
  { rank: "major", count: 2 },
  { rank: "captain", count: 3 },
  { rank: "lieutenant", count: 3 },
  { rank: "engineer", count: 3 },
  { rank: "bomb", count: 2 },
  { rank: "mine", count: 3 },
  { rank: "flag", count: 1 },
];

export function opponent(player: JunqiPlayer): JunqiPlayer {
  return player === "red" ? "black" : "red";
}

function emptyBoard(): (JunqiPiece | null)[][] {
  return Array.from({ length: JUNQI_ROWS }, () => Array.from({ length: JUNQI_COLS }, () => null));
}

function makePool(owner: JunqiPlayer): JunqiPiece[] {
  const pieces: JunqiPiece[] = [];
  let index = 0;
  for (const group of SETUP) {
    for (let count = 0; count < group.count; count += 1) {
      pieces.push({ id: `${owner[0]}${index}`, owner, rank: group.rank, revealed: false });
      index += 1;
    }
  }
  return pieces;
}

export function createInitialState(): JunqiState {
  return {
    phase: "deploy-red",
    board: emptyBoard(),
    pool: { red: makePool("red"), black: makePool("black") },
    currentPlayer: "red",
    winner: null,
    reason: null,
    moveNumber: 1,
    history: [],
  };
}

function cloneBoard(board: JunqiState["board"]): (JunqiPiece | null)[][] {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function canPlace(player: JunqiPlayer, rank: JunqiRank, row: number, col: number, board: JunqiState["board"]): boolean {
  if (!isHome(player, row) || isCamp(row, col) || board[row]?.[col]) return false;
  if (rank === "flag") return isHeadquarters(row, col);
  if (isHeadquarters(row, col)) return rank === "mine";
  if (rank === "mine") return isMineRow(player, row);
  if (rank === "bomb" && isFrontRow(player, row)) return false;
  return true;
}

function placePiece(state: JunqiState, pieceId: string, row: number, col: number): JunqiState | null {
  if (state.phase !== "deploy-red" && state.phase !== "deploy-black") return null;
  const player = state.currentPlayer;
  const pool = state.pool[player];
  const piece = pool.find((candidate) => candidate.id === pieceId);
  if (!piece || !canPlace(player, piece.rank, row, col, state.board)) return null;
  const board = cloneBoard(state.board);
  board[row][col] = piece;
  const nextPool = pool.filter((candidate) => candidate.id !== pieceId);
  return {
    ...state,
    board,
    pool: player === "red" ? { red: nextPool, black: state.pool.black } : { red: state.pool.red, black: nextPool },
    moveNumber: state.moveNumber + 1,
  };
}

function autoPlace(state: JunqiState, seed: number): JunqiState | null {
  if (state.phase !== "deploy-red" && state.phase !== "deploy-black") return null;
  const player = state.currentPlayer;
  let pool = [...state.pool[player]];
  if (pool.length === 0) return null;
  const rng = createSeededRng(seed >>> 0 || 1);
  const open = deploymentSquares(player).filter((square) => !state.board[square.row]?.[square.col]);
  const used = new Set<string>();
  const chosen = new Map<string, JunqiPiece>();
  const pick = (squares: readonly Position[]): Position | null => {
    const available = squares.filter((square) => !used.has(`${square.row},${square.col}`) && open.some((item) => item.row === square.row && item.col === square.col));
    if (available.length === 0) return null;
    const square = available[Math.floor(rng() * available.length)] as Position;
    used.add(`${square.row},${square.col}`);
    return square;
  };
  const take = (rank: JunqiRank, squares: readonly Position[]): boolean => {
    const pieces = pool.filter((piece) => piece.rank === rank);
    for (const piece of pieces) {
      const square = pick(squares);
      if (!square) return false;
      chosen.set(`${square.row},${square.col}`, piece);
      pool = pool.filter((candidate) => candidate.id !== piece.id);
    }
    return true;
  };
  const hq = open.filter((square) => isHeadquarters(square.row, square.col));
  const mines = open.filter((square) => isMineRow(player, square.row));
  const bombSquares = open.filter((square) => !isFrontRow(player, square.row) && !isHeadquarters(square.row, square.col));
  const emptyHq = hq.filter((square) => !used.has(`${square.row},${square.col}`));
  const firstMine = pool.find((piece) => piece.rank === "mine");
  if (emptyHq.length > 0 && firstMine) {
    const square = pick(emptyHq);
    if (!square) return null;
    chosen.set(`${square.row},${square.col}`, firstMine);
    pool = pool.filter((piece) => piece.id !== firstMine.id);
  }
  if (!take("flag", hq) || !take("mine", mines) || !take("bomb", bombSquares)) return null;
  const rest = open.filter((square) => !used.has(`${square.row},${square.col}`) && !isHeadquarters(square.row, square.col));
  for (const piece of pool) {
    const square = pick(rest);
    if (!square || !canPlace(player, piece.rank, square.row, square.col, state.board)) return null;
    chosen.set(`${square.row},${square.col}`, piece);
  }
  const board = cloneBoard(state.board);
  for (const [key, piece] of chosen) {
    const [row, col] = key.split(",").map(Number);
    board[row ?? 0][col ?? 0] = piece;
  }
  return {
    ...state,
    board,
    pool: player === "red" ? { red: [], black: state.pool.black } : { red: state.pool.red, black: [] },
    moveNumber: state.moveNumber + 1,
  };
}

function unplace(state: JunqiState, row: number, col: number): JunqiState | null {
  if (state.phase !== "deploy-red" && state.phase !== "deploy-black") return null;
  const piece = state.board[row]?.[col];
  if (!piece || piece.owner !== state.currentPlayer || !isHome(state.currentPlayer, row)) return null;
  const board = cloneBoard(state.board);
  board[row][col] = null;
  const player = state.currentPlayer;
  const pool = [...state.pool[player], piece];
  return {
    ...state,
    board,
    pool: player === "red" ? { red: pool, black: state.pool.black } : { red: state.pool.red, black: pool },
    moveNumber: state.moveNumber + 1,
  };
}

function ready(state: JunqiState): JunqiState | null {
  if (state.pool[state.currentPlayer].length !== 0) return null;
  if (state.phase === "deploy-red") {
    return { ...state, phase: "deploy-black", currentPlayer: "black", moveNumber: state.moveNumber + 1 };
  }
  if (state.phase === "deploy-black") {
    const started: JunqiState = { ...state, phase: "play", currentPlayer: "red", moveNumber: state.moveNumber + 1, history: [] };
    return { ...started, history: [positionKey(started)] };
  }
  return null;
}

function positionKey(state: JunqiState): string {
  let body = "";
  for (const row of state.board) {
    for (const piece of row) {
      body += piece ? `${piece.owner[0]}${RANK_CODE[piece.rank]}${piece.revealed ? "1" : "0"}` : ".";
    }
  }
  return `${body} ${state.currentPlayer[0]}`;
}

function destinations(state: JunqiState, row: number, col: number): Position[] {
  const piece = state.board[row]?.[col];
  if (!piece || piece.owner !== state.currentPlayer) return [];
  if (piece.rank === "mine" || piece.rank === "flag" || isHeadquarters(row, col)) return [];
  const found = new Map<string, Position>();
  const add = (target: Position, occupied: JunqiPiece | null) => {
    if (occupied && occupied.owner === piece.owner) return;
    if (occupied && isCamp(target.row, target.col)) return;
    if (!occupied && isHeadquarters(target.row, target.col)) return;
    found.set(`${target.row},${target.col}`, target);
  };
  for (const next of roadNeighbors(row, col)) add(next, state.board[next.row]?.[next.col] ?? null);
  if (piece.rank === "engineer") {
    const queue: Position[] = [{ row, col }];
    const seen = new Set([`${row},${col}`]);
    while (queue.length > 0) {
      const current = queue.shift() as Position;
      for (const next of railwayNeighbors(current.row, current.col)) {
        const id = `${next.row},${next.col}`;
        if (seen.has(id)) continue;
        const occupied = state.board[next.row]?.[next.col] ?? null;
        if (!occupied) {
          seen.add(id);
          add(next, null);
          queue.push(next);
        } else if (occupied.owner !== piece.owner) {
          seen.add(id);
          add(next, occupied);
        }
      }
    }
  } else {
    for (const start of railwayNeighbors(row, col)) {
      const dr = Math.sign(start.row - row);
      const dc = Math.sign(start.col - col);
      let cursor = { row, col };
      while (hasRailway(cursor, { row: cursor.row + dr, col: cursor.col + dc })) {
        const next = { row: cursor.row + dr, col: cursor.col + dc };
        const occupied = state.board[next.row]?.[next.col] ?? null;
        if (!occupied) {
          add(next, null);
          cursor = next;
          continue;
        }
        add(next, occupied);
        break;
      }
    }
  }
  return [...found.values()];
}

function playMoves(state: JunqiState): JunqiMove[] {
  const moves: JunqiMove[] = [];
  for (let row = 0; row < JUNQI_ROWS; row += 1) {
    for (let col = 0; col < JUNQI_COLS; col += 1) {
      for (const to of destinations(state, row, col)) moves.push({ type: "move", from: { row, col }, to });
    }
  }
  return moves;
}

function deployMoves(state: JunqiState): JunqiMove[] {
  const player = state.currentPlayer;
  const moves: JunqiMove[] = [];
  if (state.pool[player].length > 0) {
    for (let seed = 1; seed <= 8; seed += 1) {
      if (autoPlace(state, seed)) moves.push({ type: "auto-place", seed });
    }
  }
  for (let row = 0; row < JUNQI_ROWS; row += 1) {
    for (let col = 0; col < JUNQI_COLS; col += 1) {
      const piece = state.board[row]?.[col];
      if (piece && piece.owner === player) moves.push({ type: "unplace", row, col });
    }
  }
  for (const piece of state.pool[player]) {
    for (const square of deploymentSquares(player)) {
      if (canPlace(player, piece.rank, square.row, square.col, state.board)) {
        moves.push({ type: "place", pieceId: piece.id, row: square.row, col: square.col });
      }
    }
  }
  if (state.pool[player].length === 0) moves.push({ type: "ready" });
  return moves;
}

export function getLegalMoves(state: JunqiState): JunqiMove[] {
  if (state.phase === "over") return [];
  if (state.phase === "deploy-red" || state.phase === "deploy-black") return deployMoves(state);
  if (state.reason === "repetition") return [];
  return playMoves(state);
}

function resolveCombat(attacker: JunqiPiece, defender: JunqiPiece): { attacker: boolean; defender: boolean; flag: boolean } {
  if (defender.rank === "flag") {
    if (attacker.rank === "bomb") return { attacker: false, defender: true, flag: false };
    return { attacker: true, defender: false, flag: true };
  }
  if (attacker.rank === "bomb" || defender.rank === "bomb") return { attacker: false, defender: false, flag: false };
  if (defender.rank === "mine") {
    if (attacker.rank === "engineer") return { attacker: true, defender: false, flag: false };
    return { attacker: false, defender: true, flag: false };
  }
  const diff = RANK_STRENGTH[attacker.rank] - RANK_STRENGTH[defender.rank];
  if (diff > 0) return { attacker: true, defender: false, flag: false };
  if (diff < 0) return { attacker: false, defender: true, flag: false };
  return { attacker: false, defender: false, flag: false };
}

function movePiece(state: JunqiState, from: Position, to: Position): JunqiState | null {
  if (state.phase !== "play") return null;
  if (!playMoves(state).some((move) => move.type === "move" && move.from.row === from.row && move.from.col === from.col && move.to.row === to.row && move.to.col === to.col)) {
    return null;
  }
  const board = cloneBoard(state.board);
  const attacker = board[from.row]?.[from.col];
  if (!attacker) return null;
  const defender = board[to.row]?.[to.col] ?? null;
  board[from.row][from.col] = null;
  if (!defender) {
    board[to.row][to.col] = attacker;
  } else {
    const outcome = resolveCombat(attacker, defender);
    if (outcome.flag) {
      board[to.row][to.col] = { ...attacker, revealed: true };
      return {
        ...state,
        board,
        phase: "over",
        currentPlayer: opponent(attacker.owner),
        winner: attacker.owner,
        reason: "flag",
        moveNumber: state.moveNumber + 1,
      };
    }
    const survivor = outcome.attacker ? { ...attacker, revealed: true } : outcome.defender ? { ...defender, revealed: true } : null;
    board[to.row][to.col] = survivor;
  }
  const moved: JunqiState = {
    ...state,
    board,
    currentPlayer: opponent(attacker.owner),
    moveNumber: state.moveNumber + 1,
  };
  const key = positionKey(moved);
  const history = [...state.history, key];
  const repeats = history.filter((item) => item === key).length;
  if (repeats >= 3) {
    return { ...moved, history, phase: "over", winner: null, reason: "repetition" };
  }
  return { ...moved, history };
}

export function sameJunqiMove(a: JunqiMove, b: JunqiMove): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "ready" && b.type === "ready") return true;
  if (a.type === "auto-place" && b.type === "auto-place") return a.seed === b.seed;
  if (a.type === "place" && b.type === "place") return a.pieceId === b.pieceId && a.row === b.row && a.col === b.col;
  if (a.type === "unplace" && b.type === "unplace") return a.row === b.row && a.col === b.col;
  if (a.type === "move" && b.type === "move") {
    return a.from.row === b.from.row && a.from.col === b.from.col && a.to.row === b.to.row && a.to.col === b.to.col;
  }
  return false;
}

export function applyMove(state: JunqiState, move: JunqiMove): JunqiState {
  const next =
    move.type === "place"
      ? placePiece(state, move.pieceId, move.row, move.col)
      : move.type === "unplace"
        ? unplace(state, move.row, move.col)
        : move.type === "auto-place"
          ? autoPlace(state, move.seed)
          : move.type === "ready"
            ? ready(state)
            : movePiece(state, move.from, move.to);
  if (!next) throw new Error("Illegal move");
  return next;
}

export function isGameOver(state: JunqiState): boolean {
  if (state.phase === "over") return true;
  return state.phase === "play" && playMoves(state).length === 0;
}

export function getWinner(state: JunqiState): JunqiPlayer | null {
  if (state.phase === "over") return state.winner;
  if (state.phase === "play" && playMoves(state).length === 0) return opponent(state.currentPlayer);
  return null;
}

export function projectJunqiView(state: JunqiState, context: GameViewContext): JunqiViewState {
  const viewer = context.role === "player" && (context.player === "red" || context.player === "black") ? context.player : null;
  return {
    phase: state.phase,
    currentPlayer: state.currentPlayer,
    winner: state.winner,
    reason: state.reason,
    viewer,
    pool:
      viewer === null
        ? []
        : state.pool[viewer].map((piece) => ({ id: piece.id, rank: piece.rank })),
    board: state.board.map((row) =>
      row.map((piece) => {
        if (!piece) return null;
        const known = piece.revealed || piece.owner === viewer;
        return {
          owner: piece.owner,
          rank: known ? piece.rank : null,
          revealed: piece.revealed,
        };
      }),
    ),
  };
}

export function hiddenRankNames(view: JunqiViewState, owner: JunqiPlayer): string[] {
  const names: string[] = [];
  for (const row of view.board) {
    for (const piece of row) {
      if (piece && piece.owner === owner && piece.rank) names.push(piece.rank);
    }
  }
  return names;
}
