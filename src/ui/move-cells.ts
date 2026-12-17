import type { Position } from "../core/game/types";
import type { XiangqiMove } from "../games/xiangqi/types";
import type { GomokuMove } from "../games/gomoku/types";
import type { BanqiMove } from "../games/banqi/types";
import type { ReversiMove } from "../games/reversi/types";
import type { Connect4Move } from "../games/connect4/types";
import type { CheckersMove } from "../games/chinese-checkers/types";
import { cellById } from "../games/chinese-checkers/board";
import type { JungleMove } from "../games/jungle/types";
import type { ChessMove } from "../games/chess/types";
import type { GoMove } from "../games/go/types";
import type { JunqiMove } from "../games/junqi/types";

/**
 * 「上一步標記」用：一步棋牽涉到哪些格子。
 * 模組層級的穩定函式——useGameSession 以函式參照做 memo 依賴。
 */

/** 象棋：起點與終點。 */
export const xiangqiMoveCells = (m: XiangqiMove): readonly Position[] => [m.from, m.to];

/** 五子棋：落子那一格。 */
export const gomokuMoveCells = (m: GomokuMove): readonly Position[] => [
  { row: m.row, col: m.col },
];

/** 暗棋：翻子標被翻的那格（電腦翻的牌就靠這個找）；走子/吃子標起訖兩格。 */
export const banqiMoveCells = (m: BanqiMove): readonly Position[] =>
  m.type === "flip" ? [m.pos] : [m.from, m.to];

/** 黑白棋：落子那一格。虛手不佔格。 */
export const reversiMoveCells = (m: ReversiMove): readonly Position[] =>
  m.type === "place" ? [{ row: m.row, col: m.col }] : [];

/** 四子棋：落下的那一格。 */
export const connect4MoveCells = (m: Connect4Move): readonly Position[] => [
  { row: m.row, col: m.col },
];

/** 跳棋：起點與每一個落點。 */
export const chineseCheckersMoveCells = (m: CheckersMove): readonly Position[] => {
  const from = cellById(m.from);
  return [
    { row: from.row, col: from.col },
    ...m.path.map((id) => {
      const cell = cellById(id);
      return { row: cell.row, col: cell.col };
    }),
  ];
};

/** 鬥獸棋：起點與終點。 */
export const jungleMoveCells = (m: JungleMove): readonly Position[] => [m.from, m.to];

export const chessMoveCells = (m: ChessMove): readonly Position[] => [m.from, m.to];

export const goMoveCells = (m: GoMove): readonly Position[] => (m.type === "play" ? [{ row: m.row, col: m.col }] : []);

export const junqiMoveCells = (m: JunqiMove): readonly Position[] => {
  if (m.type === "move") return [m.from, m.to];
  if (m.type === "place" || m.type === "unplace") return [{ row: m.row, col: m.col }];
  return [];
};
