import { describe, expect, it } from "vitest";
import { GAME_COPY } from "../../src/i18n/games";
import { LOCALES, isLocale } from "../../src/i18n/locale";
import { messageKeys, translate } from "../../src/i18n";
import type { GameId } from "../../src/core/game/types";

describe("four-locale catalog", () => {
  it("accepts only the four supported locale ids", () => {
    expect(LOCALES).toEqual(["zh-Hant", "en", "ja", "ko"]);
    expect(isLocale("ja")).toBe(true);
    expect(isLocale("ko")).toBe(true);
    expect(isLocale("zh-TW")).toBe(false);
    expect(isLocale("fr")).toBe(false);
  });

  it("gives every message a non-empty string in every locale", () => {
    for (const key of messageKeys()) {
      for (const locale of LOCALES) {
        const text = translate(locale, key);
        expect(text, `${key} ${locale}`).toBeTruthy();
        expect(text, `${key} ${locale}`).not.toMatch(/undefined|\[object Object\]/);
      }
    }
  });

  it("keeps Traditional Chinese shell copy and adds Japanese and Korean names for every game", () => {
    expect(translate("zh-Hant", "app.home")).toBe("← 回首頁 Home");
    const ids = Object.keys(GAME_COPY) as GameId[];
    expect(ids).toHaveLength(19);
    for (const id of ids) {
      expect(GAME_COPY[id].name.ja.length).toBeGreaterThan(0);
      expect(GAME_COPY[id].name.ko.length).toBeGreaterThan(0);
      expect(GAME_COPY[id].description.ja.length).toBeGreaterThan(0);
      expect(GAME_COPY[id].description.ko.length).toBeGreaterThan(0);
      expect(GAME_COPY[id].name.ko).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });
});
