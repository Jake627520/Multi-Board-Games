import { describe, expect, it } from "vitest";
import { armDaily, calendarDate, clearDaily, dailySeed, peekDailySeed } from "../../src/core/daily/challenge";
import { TUTORIALS } from "../../src/content/tutorials";
import { translate } from "../../src/i18n";
import { buildServiceWorker } from "../../src/pwa/sw-script";
import type { GameId } from "../../src/core/game/types";

describe("platform completion helpers", () => {
  it("keeps Traditional Chinese as the default copy and switches known shell strings", () => {
    expect(translate("zh-Hant", "app.title")).toBe("多棋類遊戲平台");
    expect(translate("en", "app.title")).toBe("Multi Board Games");
    expect(translate("ja", "app.title")).toBe("ボードゲーム集");
    expect(translate("ko", "app.title")).toBe("보드게임 모음");
    expect(translate("zh-Hant", "status.undo")).toBe("悔棋");
    expect(translate("en", "home.pvp")).not.toMatch(/[\u4e00-\u9fff]/);
    expect(translate("ko", "home.pvp")).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it("gives every game a tutorial in all four languages", () => {
    const ids = Object.keys(TUTORIALS) as GameId[];
    expect(ids).toHaveLength(19);
    for (const id of ids) {
      expect(TUTORIALS[id].steps["zh-Hant"].length).toBeGreaterThan(0);
      expect(TUTORIALS[id].steps.en.length).toBeGreaterThan(0);
      expect(TUTORIALS[id].steps.ja.length).toBeGreaterThan(0);
      expect(TUTORIALS[id].steps.ko.length).toBeGreaterThan(0);
      expect(TUTORIALS[id].steps.en.join(" ")).not.toMatch(/[\u4e00-\u9fff]/);
      expect(TUTORIALS[id].steps.ko.join(" ")).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it("derives a stable daily seed and a relative service worker", () => {
    expect(dailySeed("2048", "2026-12-17")).toBe(dailySeed("2048", "2026-12-17"));
    expect(dailySeed("2048", "2026-12-17")).not.toBe(dailySeed("minesweeper", "2026-12-17"));
    expect(calendarDate(new Date("2026-12-17T12:00:00"))).toBe("2026-12-17");
    clearDaily();
    expect(peekDailySeed("2048")).toBeNull();
    armDaily("2048", "2026-12-17");
    expect(peekDailySeed("2048")).toBe(dailySeed("2048", "2026-12-17"));
    expect(peekDailySeed("2048")).toBe(dailySeed("2048", "2026-12-17"));
    const script = buildServiceWorker(["assets/index.js", "./index.html"]);
    expect(script).toContain("./assets/index.js");
    expect(script).toContain("./index.html");
    expect(script).not.toContain("eval(");
    expect(script).toContain('caches.match("./index.html", { ignoreVary: true })');
    expect(script).toContain("content-encoding");
    expect(script).not.toMatch(/access-control-allow-origin/i);
  });
});
