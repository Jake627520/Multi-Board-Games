import type { GameId } from "../core/game/types";
import type { Locale } from "../i18n";

export interface Tutorial {
  readonly title: Record<Locale, string>;
  readonly steps: Record<Locale, readonly string[]>;
}

function both(zhTitle: string, enTitle: string, zhSteps: readonly string[], enSteps: readonly string[]): Tutorial {
  return { title: { "zh-Hant": zhTitle, en: enTitle }, steps: { "zh-Hant": zhSteps, en: enSteps } };
}

export const TUTORIALS: Record<GameId, Tutorial> = {
  xiangqi: both(
    "中國象棋",
    "Xiangqi",
    ["紅先。將、士、象、馬、車、炮、兵各依傳統走法。", "不能送將。將帥不可照面。", "困斃也算輸。長將判負，三次重複可和。"],
    ["Red moves first. Each piece follows traditional Xiangqi movement.", "You cannot leave your general in check, and the generals cannot face each other.", "Stalemate loses. Perpetual check loses. Threefold repetition can draw."],
  ),
  gomoku: both(
    "五子棋",
    "Gomoku",
    ["黑先，在交點落下。先連成五子者勝。", "自由規則沒有禁手。禁手規則只限制黑方的三三、四四與長連，成五仍然算贏。"],
    ["Black plays first on an intersection. Five in a row wins.", "Freestyle has no forbidden moves. The forbidden-move rules limit only Black's double-three, double-four, and overlines."],
  ),
  banqi: both(
    "暗棋",
    "Banqi",
    ["棋子先蓋著。翻開的第一子決定你的顏色。", "階級大的吃小的，兵可以吃將，炮要隔一子跳吃。", "你和電腦都看不到尚未翻開的棋是什麼。"],
    ["Pieces start face down. The first flip sets your color.", "Higher ranks capture lower ones, a soldier can capture the general, and cannons jump one screen.", "You and the computer cannot see unflipped pieces."],
  ),
  reversi: both(
    "黑白棋",
    "Reversi",
    ["黑先。落子必須夾住並翻轉對方至少一枚棋。", "沒有合法落子就虛手。雙方都不能下時，棋子多的贏。"],
    ["Black plays first. A move must flank and flip at least one opponent disc.", "Pass when you have no move. When neither side can move, the higher disc count wins."],
  ),
  connect4: both(
    "四子棋",
    "Connect Four",
    ["紅先。點一欄，棋子落到該欄最低的空位。", "橫、直、斜先連四子者勝。滿盤沒有四連就是和局。"],
    ["Red drops first. A piece falls to the lowest empty cell of that column.", "Four in a row wins. A full board with no four is a draw."],
  ),
  "chinese-checkers": both(
    "跳棋",
    "Chinese Checkers",
    ["紅在下方，先行。走到鄰洞，或連跳過相鄰的棋。", "跳可以轉彎。先把自己的十子都送進對面目標區者勝。"],
    ["Red starts at the bottom. Step to a neighbor, or jump in a chain.", "Jumps may turn. The first to move all ten pieces into the opposite corner wins."],
  ),
  jungle: both(
    "鬥獸棋",
    "Jungle",
    ["黑先。八獸階級固定，鼠在陸上能吃象。", "獅虎可沿直線跳過河。走進對方獸穴就贏。無步可走的一方輸。"],
    ["Black moves first. Ranks are fixed, and the rat captures the elephant on land.", "Lions and tigers jump the river in a straight line. Entering the opponent's den wins."],
  ),
  chess: both(
    "國際象棋",
    "Chess",
    ["白先。王、后、車、象、馬、兵依標準走法。", "可以王車易位、吃過路兵、升變。被將軍必須應對。", "將死輸，逼和、三次重複、五十步、子力不足都是和局。和局由棋盤直接宣布。"],
    ["White moves first, with standard piece movement.", "Castling, en passant, and promotion are included. Check must be answered.", "Checkmate loses. Stalemate, threefold repetition, the fifty-move rule, and insufficient material draw, and the board declares them."],
  ),
  go: both(
    "圍棋（9 路）",
    "Go (9×9)",
    ["黑先。棋子下在交叉點，沒有氣的一塊棋會被提掉。不能自殺。", "位置超劫：不能下回先前出現過的棋子配置，所以簡單劫也不能立刻提回。", "雙方連續棄權後，用中國規則數面積。白貼 7.5 目。死子要自己提掉，棋盤不會代判。"],
    ["Black plays first. A group with no liberties is captured. Suicide is illegal.", "Positional superko forbids any earlier stone arrangement, including an immediate ko recapture.", "After two passes, Chinese area scoring applies. White receives 7.5 komi. Capture dead stones yourself."],
  ),
  junqi: both(
    "軍棋（陸戰棋）",
    "Junqi (Luzhanqi)",
    ["兩人各 25 子，先在己方佈陣。軍旗必須放進大本營，地雷只放後兩排，炸彈不放前線，行營留空。", "暗子只有主人知道。走到對方棋上才交戰：階級高的留下，相同或炸彈則同盡，只有工兵能挖地雷。", "行營裡的棋不能被吃。鐵路可直走；工兵能在鐵路轉彎。奪下軍旗者勝。本機存檔仍含雙方佈陣，畫面上的投影與電腦都不含對方暗子。"],
    ["Each side places 25 pieces. The flag must sit in a headquarters, mines only in the back two rows, bombs off the front line, and camps start empty.", "Only the owner knows a hidden piece. Battle resolves on contact: higher rank stays, equals and bombs both die, and only an engineer defuses a mine.", "Pieces in camps cannot be captured. Railway pieces move straight; engineers may turn. Capturing the flag wins. A local save still holds both setups; the on-screen view and the computer do not."],
  ),
  "2048": both(
    "2048",
    "2048",
    ["滑動整盤。相同數字相撞會合成下一個 2 的次方。", "合出 2048 即過關，之後仍可繼續。盤面塞滿且無法移動就結束。", "今日挑戰用當天的日期當隨機種子，同一天開出的新局相同。"],
    ["Slide the board. Equal tiles merge into the next power of two.", "Reaching 2048 wins, and you may keep going. A full board with no move ends the game.", "The daily challenge uses the date as its random seed, so a new game is the same all day."],
  ),
  minesweeper: both(
    "踩地雷",
    "Minesweeper",
    ["點開空格。數字表示周圍的地雷數。", "右鍵或長按插旗。第一次點開不會是地雷。", "今日挑戰固定當天的地雷配置。"],
    ["Open a cell. A number counts neighboring mines.", "Right-click or long-press to flag. The first open is never a mine.", "The daily challenge uses a fixed mine layout for the date."],
  ),
  sudoku: both(
    "數獨",
    "Sudoku",
    ["每一列、每一行、每一個九宮格都要有 1 到 9，且不重複。", "提示格不能改。填滿且沒有衝突即完成。", "今日挑戰是當天固定的一題。"],
    ["Each row, column, and box contains the digits 1 through 9 once.", "Given clues stay fixed. The puzzle is complete when it is full and valid.", "The daily challenge is a stable puzzle for the date."],
  ),
  memory: both(
    "翻牌配對",
    "Memory Match",
    ["翻開兩張。相同就留下，不同就蓋回。", "可以單人計時，或兩人輪流。", "今日挑戰用當天的牌序。"],
    ["Flip two cards. Matches stay up. The others turn down.", "Play solo on a clock, or take turns with another player.", "The daily challenge shuffles the cards from the date."],
  ),
  wordle: both(
    "猜字",
    "Wordle",
    ["猜一個五字母英文單字，最多六次。", "綠色是位置正確，黃色是字裡有但位置不對。先標綠色，再從左到右標黃色。", "每天的謎底由日期決定。練習局不影響每日連勝。"],
    ["Guess a five-letter word in six tries.", "Green is the right letter in the right place. Yellow is a letter that is in the word elsewhere. Greens are marked before yellows.", "The daily answer comes from the date. Practice does not change the daily streak."],
  ),
  tetris: both(
    "俄羅斯方塊",
    "Tetris",
    ["左右移動、旋轉，讓方塊落滿一列。", "滿列會消除。方塊堆到頂就結束。可以暫存一個方塊。"],
    ["Move and rotate falling pieces to complete lines.", "A full line clears. Stacking to the top ends the game. You can hold one piece."],
  ),
  snake: both(
    "貪食蛇",
    "Snake",
    ["控制蛇吃到食物。吃到會變長。", "撞到牆或自己的身體就結束。"],
    ["Steer the snake into the food. It grows when it eats.", "Hitting a wall or your own body ends the game."],
  ),
  breakout: both(
    "打磚塊",
    "Breakout",
    ["移動底板把球彈回去。", "球打掉磚塊。球掉下去就失去一條命。"],
    ["Move the paddle to keep the ball in play.", "The ball clears bricks. A missed ball costs a life."],
  ),
  pong: both(
    "乒乓球",
    "Pong",
    ["左方用鍵盤或觸控移動。把球打過對方。", "可以兩人對打，或跟電腦打。"],
    ["Move the left paddle and send the ball past the other side.", "Play with another person, or against the computer."],
  ),
};

export function tutorialFor(id: GameId, locale: Locale): { readonly title: string; readonly steps: readonly string[] } {
  const tutorial = TUTORIALS[id];
  return { title: tutorial.title[locale], steps: tutorial.steps[locale] };
}
