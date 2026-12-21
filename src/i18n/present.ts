import { translate, type Locale, type MessageKey } from "./index";

const EXACT: Record<string, MessageKey> = {
  移動失敗: "err.move",
  讀取存檔失敗: "err.read",
  找不到指定存檔: "err.missing",
  無法進入回放: "err.replay",
  "AI 走步失敗": "err.ai",
  "踩到地雷了。": "mine.hit",
  "全部安全格都揭開了。": "mine.clear",
  "先揭開一格，提示才有數字可以推論。": "mine.needReveal",
  "這一格一定是地雷。": "mine.mustMine",
  "依周圍的數字，這一格是安全的。": "mine.safe",
  "目前沒有確定的推論。提示改揭開一格一定安全的格子。": "mine.guess",
  "同一列、欄或宮有重複數字。": "sudoku.conflict",
  "這不是這題的正解。": "sudoku.wrong",
  "正解。": "sudoku.solved",
  "這一格只剩一個合理數字。": "sudoku.only",
  "簡單推論已經用完，這一格依正解填入。": "sudoku.fallback",
  "這兩張不相同。": "memory.mismatch",
  練習: "wordle.practice",
  "需要五個字母。": "wordle.needFive",
  "不在詞表中。": "wordle.notWord",
  "猜中了。": "wordle.correct",
};

const XIANGQI_PIECE: Record<Locale, Record<string, string>> = {
  "zh-Hant": {},
  en: {
    帥: "General",
    將: "General",
    仕: "Advisor",
    士: "Advisor",
    相: "Elephant",
    象: "Elephant",
    馬: "Horse",
    車: "Chariot",
    炮: "Cannon",
    兵: "Soldier",
    卒: "Soldier",
  },
  ja: {
    帥: "帥",
    將: "将",
    仕: "仕",
    士: "士",
    相: "相",
    象: "象",
    馬: "馬",
    車: "車",
    炮: "砲",
    兵: "兵",
    卒: "卒",
  },
  ko: {
    帥: "수",
    將: "장",
    仕: "사",
    士: "사",
    相: "상",
    象: "상",
    馬: "마",
    車: "차",
    炮: "포",
    兵: "병",
    卒: "졸",
  },
};

const NUMERAL: Record<string, string> = {
  一: "1",
  二: "2",
  三: "3",
  四: "4",
  五: "5",
  六: "6",
  七: "7",
  八: "8",
  九: "9",
};

const DIRECTION: Record<Exclude<Locale, "zh-Hant">, Record<string, string>> = {
  en: { 進: "advances", 退: "retreats", 平: "across to" },
  ja: { 進: "進む", 退: "退く", 平: "横へ" },
  ko: { 進: "진", 退: "퇴", 平: "횡" },
};

const JUNGLE: Record<Exclude<Locale, "zh-Hant">, Record<string, string>> = {
  en: { 鼠: "Rat", 貓: "Cat", 狗: "Dog", 狼: "Wolf", 豹: "Leopard", 虎: "Tiger", 獅: "Lion", 象: "Elephant" },
  ja: { 鼠: "鼠", 貓: "猫", 狗: "犬", 狼: "狼", 豹: "豹", 虎: "虎", 獅: "獅子", 象: "象" },
  ko: { 鼠: "쥐", 貓: "고양이", 狗: "개", 狼: "늑대", 豹: "표범", 虎: "호랑이", 獅: "사자", 象: "코끼리" },
};

const PASS: Record<Exclude<Locale, "zh-Hant">, string> = {
  en: "Pass",
  ja: "パス",
  ko: "패스",
};

const FLIP: Record<Exclude<Locale, "zh-Hant">, string> = {
  en: "Flip",
  ja: "めくる",
  ko: "뒤집기",
};

const FRONT: Record<Exclude<Locale, "zh-Hant">, string> = { en: "Front", ja: "前の", ko: "앞" };
const REAR: Record<Exclude<Locale, "zh-Hant">, string> = { en: "Rear", ja: "後ろの", ko: "뒤" };

function numeral(token: string): string {
  return NUMERAL[token] ?? token;
}

function translatedLocale(locale: Locale): locale is Exclude<Locale, "zh-Hant"> {
  return locale !== "zh-Hant";
}

/**
 * Localized reading of a stored move description.
 * The saved notation stays in its original form.
 */
export function presentNotation(locale: Locale, notation: string): string {
  if (!translatedLocale(locale)) return notation;
  if (notation === "虛手") return PASS[locale];
  if (notation.startsWith("翻 ")) return `${FLIP[locale]} ${notation.slice(2)}`;
  const xiangqi = notation.match(
    /^([前後])?([帥將仕士相象馬車炮兵卒])([一二三四五六七八九1-9])?([進退平])([一二三四五六七八九1-9])$/,
  );
  if (xiangqi) {
    const [, front, piece, file, direction, destination] = xiangqi;
    const name = XIANGQI_PIECE[locale][piece ?? ""] ?? piece;
    const who =
      front === "前"
        ? locale === "en"
          ? `Front ${name?.toLowerCase()}`
          : `${FRONT[locale]}${locale === "ja" ? "" : " "}${name}`
        : front === "後"
          ? locale === "en"
            ? `Rear ${name?.toLowerCase()}`
            : `${REAR[locale]}${locale === "ja" ? "" : " "}${name}`
          : name;
    const fileText = file ? `${numeral(file)} ` : "";
    return `${who} ${fileText}${DIRECTION[locale][direction ?? ""] ?? direction} ${numeral(destination ?? "")}`;
  }
  const jungle = notation.match(/^([鼠貓狗狼豹虎獅象]) (.+)$/);
  if (jungle) return `${JUNGLE[locale][jungle[1] ?? ""] ?? jungle[1]} ${jungle[2]}`;
  return notation;
}

/**
 * Localized reading of a message the engines still store in Traditional Chinese.
 */
export function presentPhrase(locale: Locale, text: string): string {
  if (!translatedLocale(locale) || text === "") return text;
  const key = EXACT[text];
  if (key) return translate(locale, key);
  if (text === "虛手") return PASS[locale];
  const done = text.match(/^完成，(\d+) 步。$/);
  if (done) return translate(locale, "memory.done", { moves: done[1] ?? "" });
  const tied = text.match(/^平手，(\d+) : (\d+)。$/);
  if (tied) return translate(locale, "memory.tied", { left: tied[1] ?? "", right: tied[2] ?? "" });
  const won = text.match(/^(甲|乙)勝，(\d+) : (\d+)。$/);
  if (won) {
    return translate(locale, "memory.won", {
      player: won[1] === "甲" ? translate(locale, "memory.playerA") : translate(locale, "memory.playerB"),
      left: won[2] ?? "",
      right: won[3] ?? "",
    });
  }
  const today = text.match(/^今日 (\d{4}-\d{2}-\d{2})$/);
  if (today) return translate(locale, "wordle.today", { date: today[1] ?? "" });
  const answer = text.match(/^今日答案是 ([A-Z]+)。$/);
  if (answer) return translate(locale, "wordle.answer", { word: answer[1] ?? "" });
  const steps = text.match(/^(\d+) 步$/);
  if (steps) return translate(locale, "memory.moves", { n: steps[1] ?? "" });
  return presentNotation(locale, text);
}
