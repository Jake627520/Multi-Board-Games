import type { GameId } from "../core/game/types";
import type { Locale } from "./locale";

interface GameCopy {
  readonly name: Record<Locale, string>;
  readonly description: Record<Locale, string>;
}

/**
 * Hub names and one-line descriptions.
 * Traditional Chinese and English stay aligned with the existing manifests.
 */
export const GAME_COPY: Record<GameId, GameCopy> = {
  xiangqi: {
    name: { "zh-Hant": "中國象棋", en: "Xiangqi", ja: "シャンチー", ko: "샹치" },
    description: {
      "zh-Hant": "河界分兩岸，將帥不出九宮；車馬炮各展其能，擒王者勝。",
      en: "Divided by the river, generals stay in palace; deploy chariots, horses, and cannons to checkmate the enemy King.",
      ja: "河を挟んだ対局。帥・将は九宮から出ず、車・馬・砲を繰り出して相手の王を詰ませます。",
      ko: "강을 사이에 두고 둡니다. 장수는 궁을 벗어나지 못하고, 차·마·포로 상대 왕을 잡으면 이깁니다.",
    },
  },
  gomoku: {
    name: { "zh-Hant": "五子棋", en: "Gomoku", ja: "五目並べ", ko: "오목" },
    description: {
      "zh-Hant": "黑先白後輪流落子，橫、直、斜任一方向先連成五子者勝。",
      en: "Players alternate placing black and white stones; the first to align five stones in any direction wins.",
      ja: "黒番から交互に打ち、縦・横・斜めのいずれかに先に五つ並べた方が勝ちです。",
      ko: "흑이 먼저 두고, 가로·세로·대각선 중 한 줄에 다섯 알을 먼저 이으면 이깁니다.",
    },
  },
  banqi: {
    name: { "zh-Hant": "暗棋", en: "Banqi", ja: "バンチー", ko: "반기" },
    description: {
      "zh-Hant": "棋子全部倒扣，翻開才知敵我；階級相剋，吃光對方即勝。",
      en: "Pieces start face-down. Flip to reveal allegiance and use rank hierarchy to eliminate the opponent.",
      ja: "駒はすべて裏向き。めくって初めて敵味方が分かり、位の高い駒で相手を取り切ります。",
      ko: "말이 모두 뒤집혀 있습니다. 열어 편을 확인하고, 계급으로 상대 말을 모두 잡으면 이깁니다.",
    },
  },
  reversi: {
    name: { "zh-Hant": "黑白棋", en: "Reversi", ja: "リバーシ", ko: "리버시" },
    description: {
      "zh-Hant": "黑子先行，落子必須夾住並翻轉對方；無法落子則虛手，子多者勝。",
      en: "Black moves first. A placement must flank and flip opponent discs; a player who cannot move passes. Most discs wins.",
      ja: "黒番から。相手の石を挟んで返し、打てなければパス。最後に石が多い方が勝ちです。",
      ko: "흑이 먼저 둡니다. 상대 돌을 끼워 뒤집고, 둘 곳이 없으면 패스합니다. 돌이 더 많은 쪽이 이깁니다.",
    },
  },
  connect4: {
    name: { "zh-Hant": "四子棋", en: "Connect Four", ja: "コネクトフォー", ko: "커넥트 포" },
    description: {
      "zh-Hant": "紅先黑後，棋子落入該欄最低的空位；橫、直、斜先連四子者勝，滿盤未連則和。",
      en: "Red drops first. A piece falls to the lowest empty cell of the column. Four in a row wins; a full board with no four is a draw.",
      ja: "赤番から。駒はその列のいちばん下の空きに落ちます。縦横斜めに四つ並べた方が勝ち、埋まって四つがなければ引き分けです。",
      ko: "빨강이 먼저 둡니다. 말은 그 줄의 가장 아래 빈칸으로 떨어집니다. 가로·세로·대각선으로 넷을 먼저 이으면 이기고, 판이 가득 차면 비깁니다.",
    },
  },
  "chinese-checkers": {
    name: { "zh-Hant": "跳棋", en: "Chinese Checkers", ja: "ダイヤモンドゲーム", ko: "다이아몬드 게임" },
    description: {
      "zh-Hant": "標準星盤兩人對坐。一步走鄰洞，或連跳過相鄰棋子；先把十子走滿對面角者勝。",
      en: "Two players on the standard star. Step to an adjacent hole or chain jumps. Fill the opposite corner to win.",
      ja: "標準の星型盤で向かい合います。隣の穴へ進むか、隣の駒を飛び越えます。向かいの角を十個で埋めた方が勝ちです。",
      ko: "표준 별판에서 마주 앉습니다. 옆 구멍으로 가거나 이웃 말을 뛰어넘습니다. 맞은편 모서리 열 칸을 먼저 채우면 이깁니다.",
    },
  },
  jungle: {
    name: { "zh-Hant": "鬥獸棋", en: "Jungle", ja: "闘獣棋", ko: "동물장기" },
    description: {
      "zh-Hant": "七路九行，八獸有序。鼠能克象，獅虎可跳河；走入對方獸穴者勝，無子可走者負。",
      en: "Seven by nine, eight ranked animals. The rat captures the elephant, and lions and tigers leap the river. Enter the enemy den to win.",
      ja: "七列九段、八種の獣に順位があります。鼠は象を取れ、獅子と虎は川を跳び越せます。相手の巣に入れば勝ちです。",
      ko: "가로 일곱, 세로 아홉, 여덟 짐승에 서열이 있습니다. 쥐는 코끼리를 잡고, 사자와 호랑이는 강을 건넙니다. 상대 굴에 들어가면 이깁니다.",
    },
  },
  chess: {
    name: { "zh-Hant": "國際象棋", en: "Chess", ja: "チェス", ko: "체스" },
    description: {
      "zh-Hant": "白先。含王車易位、吃過路兵、升變、將軍、將死、逼和，以及三次重複、五十步、子力不足的和局。",
      en: "White moves first. Castling, en passant, promotion, check, checkmate, stalemate, and draws by repetition, the fifty-move rule, and insufficient material.",
      ja: "白番から。キャスリング、アンパッサン、プロモーション、王手、チェックメイト、ステイルメイト、および千日手相当・50手・駒不足の引き分けがあります。",
      ko: "백이 먼저 둡니다. 캐슬링, 앙파상, 승급, 체크, 체크메이트, 스테일메이트와 동형반복·50수·기물 부족 무승부가 있습니다.",
    },
  },
  go: {
    name: { "zh-Hant": "圍棋", en: "Go", ja: "囲碁", ko: "바둑" },
    description: {
      "zh-Hant": "9 路。黑先。禁自殺、位置超劫；連棄兩手後以中國規則面積計分，白貼 7.5 目。",
      en: "9×9. Black first. No suicide, positional superko. After two passes, Chinese area scoring with 7.5 komi for white.",
      ja: "九路盤。黒番から。自殺手は禁止、局面の超コウあり。双方が続けてパスしたら中国ルールの面積計算で、白に7.5目のコミがあります。",
      ko: "9줄 판. 흑이 먼저 둡니다. 자살수는 금지이고 위치 슈퍼코가 있습니다. 양쪽이 연속 패스하면 중국식 집계산을 하며 백에게 7.5집이 있습니다.",
    },
  },
  junqi: {
    name: { "zh-Hant": "軍棋", en: "Junqi", ja: "陸軍棋", ko: "육군기" },
    description: {
      "zh-Hant": "兩人陸戰棋。暗子佈陣，階級較高者勝，工兵挖雷，炸彈同盡，奪旗勝。",
      en: "Two-player Luzhanqi. Hidden deployment. Higher rank wins, engineers defuse mines, bombs destroy both, capturing the flag wins.",
      ja: "二人用の陸軍棋。駒は伏せて配置します。位の高い駒が勝ち、工兵は地雷を処理し、爆弾は相打ち、軍旗を奪えば勝ちです。",
      ko: "2인용 육군기. 말을 숨겨 배치합니다. 계급이 높은 쪽이 이기고, 공병은 지뢰를 제거하며, 폭탄은 함께 사라지고, 군기를 빼앗으면 이깁니다.",
    },
  },
  "2048": {
    name: { "zh-Hant": "2048", en: "2048", ja: "2048", ko: "2048" },
    description: {
      "zh-Hant": "單人。滑動合併相同數字，目標是做出 2048。可悔棋，也可請助手建議下一步。",
      en: "Single player. Slide matching tiles together until you reach 2048. Undo and a suggested move are available.",
      ja: "一人用。同じ数字を滑らせて合体させ、2048を目指します。待ったと次の一手の提案が使えます。",
      ko: "혼자 합니다. 같은 숫자를 밀어 합쳐 2048을 만듭니다. 무르기와 다음 수 제안이 있습니다.",
    },
  },
  minesweeper: {
    name: { "zh-Hant": "踩地雷", en: "Minesweeper", ja: "マインスイーパー", ko: "지뢰찾기" },
    description: {
      "zh-Hant": "單人。第一下落在安全區。可選難度、插旗、對數字和弦，提示會先走能確定的推論。",
      en: "Single player. The first click is safe. Choose a difficulty, flag, chord, and take a hint that prefers a forced move.",
      ja: "一人用。最初の一手は安全です。難易度、旗、数字の一括開きがあり、ヒントは確定できる推理を優先します。",
      ko: "혼자 합니다. 첫 클릭은 안전합니다. 난이도, 깃발, 숫자 일괄 열기가 있고, 힌트는 확실한 추론을 먼저 씁니다.",
    },
  },
  sudoku: {
    name: { "zh-Hant": "數獨", en: "Sudoku", ja: "数独", ko: "스도쿠" },
    description: {
      "zh-Hant": "單人。每盤都只有一組解。可記候選數字、悔棋、逐步提示，並檢查是否為正解。",
      en: "Single player. Every generated puzzle has one solution. Notes, undo, stepwise hints, and solution checking.",
      ja: "一人用。どの問題も解は一つです。候補メモ、待った、段階的なヒント、正解チェックができます。",
      ko: "혼자 합니다. 모든 문제는 답이 하나뿐입니다. 후보 메모, 무르기, 단계 힌트, 정답 확인이 있습니다.",
    },
  },
  memory: {
    name: { "zh-Hant": "翻牌配對", en: "Memory Match", ja: "神経衰弱", ko: "카드 짝 맞추기" },
    description: {
      "zh-Hant": "單人或同機雙人。翻開兩張相同的牌即配對。單人計時、計步；雙人配對後可再翻一次。",
      en: "Solo or local two-player. Flip two matching cards to clear them. Solo records time and moves; a match lets the same player go again.",
      ja: "一人または同じ端末で二人。同じ絵の札を二枚めくると揃います。一人は時間と手数を記録し、二人では揃えるともう一度めくれます。",
      ko: "혼자 또는 한 기기에서 둘이 합니다. 같은 그림 두 장을 뒤집으면 맞춥니다. 혼자는 시간과 횟수를 기록하고, 둘이면 맞춘 사람이 한 번 더 뒤집습니다.",
    },
  },
  wordle: {
    name: { "zh-Hant": "猜字", en: "Wordle", ja: "ワードル", ko: "워들" },
    description: {
      "zh-Hant": "單人。每天一個五字母英文單字，六次機會。重複字母會各自計色，不會多算。",
      en: "Single player. One five-letter word each day, six guesses. Repeated letters are scored one by one.",
      ja: "一人用。毎日ひとつの五文字の英単語を、六回まで当てます。同じ文字が重なっても、色は一文字ずつ付きます。",
      ko: "혼자 합니다. 매일 다섯 글자 영어 단어 하나를 여섯 번 안에 맞힙니다. 같은 글자가 반복돼도 색은 글자마다 따로 매깁니다.",
    },
  },
  tetris: {
    name: { "zh-Hant": "俄羅斯方塊", en: "Tetris", ja: "テトリス", ko: "테트리스" },
    description: {
      "zh-Hant": "左右移動、旋轉、消行。單人一直玩到頂；雙人消兩行以上會把垃圾行丟給對方。",
      en: "Move, rotate, and clear lines. Solo play ends at the top. In two-player, a double or better sends garbage.",
      ja: "左右に動かし、回転してラインを消します。一人用は天井まで積むと終わり、二人用では二列以上消すと相手におじゃまが送られます。",
      ko: "좌우로 옮기고 회전해 줄을 지웁니다. 혼자는 꼭대기까지 쌓이면 끝나고, 둘이서는 두 줄 이상 지우면 상대에게 방해 줄이 갑니다.",
    },
  },
  snake: {
    name: { "zh-Hant": "貪食蛇", en: "Snake", ja: "ヘビゲーム", ko: "스네이크" },
    description: {
      "zh-Hant": "吃到食物會變長也會變快。撞牆、撞到自己或另一條蛇就結束。",
      en: "Food makes the snake longer and faster. Hitting a wall, yourself, or the other snake ends the run.",
      ja: "餌を食べると長くなり、速くなります。壁、自分、もう一匹のヘビに当たると終わりです。",
      ko: "먹이를 먹으면 길어지고 빨라집니다. 벽, 자기 몸, 다른 뱀에 부딪히면 끝납니다.",
    },
  },
  breakout: {
    name: { "zh-Hant": "打磚塊", en: "Breakout", ja: "ブロック崩し", ko: "벽돌깨기" },
    description: {
      "zh-Hant": "單人。擋板把球彈回去，磚會碎、會加分。三關，三條命。",
      en: "Single player. Bounce the ball, break bricks, and clear three levels. You have three lives.",
      ja: "一人用。パドルで球を返し、ブロックを割って三点をクリアします。残機は三つです。",
      ko: "혼자 합니다. 패들로 공을 튕겨 벽돌을 깨고 세 단계를 클리어합니다. 목숨은 세 개입니다.",
    },
  },
  pong: {
    name: { "zh-Hant": "乒乓球", en: "Pong", ja: "ポン", ko: "퐁" },
    description: {
      "zh-Hant": "雙人各控一邊，或左邊由你、右邊由電腦。先得 7 分。",
      en: "Two local paddles, or play the left paddle against the computer. First to 7.",
      ja: "二人で左右のパドルを操作するか、左を自分、右をコンピュータが動かします。先に7点取った方が勝ちです。",
      ko: "둘이 양쪽 패들을 맡거나, 왼쪽은 나, 오른쪽은 컴퓨터가 맡습니다. 먼저 7점을 내면 이깁니다.",
    },
  },
};

export function gameName(id: GameId, locale: Locale, fallback?: { readonly name: string; readonly latinName?: string }): string {
  const copy = GAME_COPY[id];
  if (copy) return copy.name[locale];
  if (locale === "en") return fallback?.latinName ?? fallback?.name ?? id;
  return fallback?.name ?? id;
}

export function gameDescription(
  id: GameId,
  locale: Locale,
  fallback?: { readonly description?: string; readonly descriptionEn?: string },
): string | undefined {
  const copy = GAME_COPY[id];
  if (copy) return copy.description[locale];
  if (locale === "zh-Hant") return fallback?.description;
  if (locale === "en") return fallback?.descriptionEn;
  return fallback?.descriptionEn ?? fallback?.description;
}
