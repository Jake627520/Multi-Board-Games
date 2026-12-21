import { describe, expect, it } from "vitest";
import { presentNotation, presentPhrase } from "../../src/i18n/present";

describe("stored Traditional Chinese shown in English", () => {
  it("reads Xiangqi notation without changing the saved form", () => {
    expect(presentNotation("zh-Hant", "炮八平五")).toBe("炮八平五");
    expect(presentNotation("en", "炮八平五")).toBe("Cannon 8 across to 5");
    expect(presentNotation("en", "前車進一")).toBe("Front chariot advances 1");
    expect(presentNotation("en", "馬2進3")).toBe("Horse 2 advances 3");
  });

  it("reads Jungle, Banqi, and Reversi descriptions", () => {
    expect(presentNotation("zh-Hant", "虎 0,0-1,0")).toBe("虎 0,0-1,0");
    expect(presentNotation("en", "虎 0,0-1,0")).toBe("Tiger 0,0-1,0");
    expect(presentNotation("en", "翻 (0,1)")).toBe("Flip (0,1)");
    expect(presentNotation("en", "虛手")).toBe("Pass");
    expect(presentNotation("en", "h8")).toBe("h8");
  });

  it("reads puzzle messages the engines still store in Chinese", () => {
    expect(presentPhrase("zh-Hant", "猜中了。")).toBe("猜中了。");
    expect(presentPhrase("en", "猜中了。")).toBe("Correct.");
    expect(presentPhrase("en", "完成，12 步。")).toBe("Done in 12 moves.");
    expect(presentPhrase("en", "甲勝，3 : 1。")).toBe("A wins, 3 : 1.");
    expect(presentPhrase("en", "今日答案是 CRANE。")).toBe("Today's word is CRANE.");
    expect(presentPhrase("en", "全部安全格都揭開了。")).toBe("Every safe square is open.");
    expect(presentPhrase("en", "正解。")).toBe("Solved.");
  });

  it("reads the same stored Chinese in Japanese and Korean without changing saves", () => {
    expect(presentNotation("ja", "炮八平五")).toBe("砲 8 横へ 5");
    expect(presentNotation("ko", "炮八平五")).toBe("포 8 횡 5");
    expect(presentNotation("ja", "虛手")).toBe("パス");
    expect(presentNotation("ko", "翻 (0,1)")).toBe("뒤집기 (0,1)");
    expect(presentNotation("ja", "虎 0,0-1,0")).toBe("虎 0,0-1,0");
    expect(presentPhrase("ja", "猜中了。")).toBe("正解です。");
    expect(presentPhrase("ko", "完成，12 步。")).toBe("12수 만에 끝났습니다.");
    expect(presentPhrase("ko", "甲勝，3 : 1。")).toBe("갑 승리, 3 : 1.");
    expect(presentPhrase("ja", "今日答案是 CRANE。")).toBe("今日の答えは CRANE です。");
  });
});
