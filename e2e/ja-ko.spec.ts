import { expect, test, type Page } from "@playwright/test";

async function hanOutsideGlyphs(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluate((root) => {
    const han = /[\u4e00-\u9fff]/;
    const found: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement;
      if (parent?.closest("[data-piece-glyph]")) continue;
      const text = walker.currentNode.textContent ?? "";
      if (han.test(text)) found.push(text.trim());
    }
    root.querySelectorAll("[aria-label], [title]").forEach((el) => {
      if ((el as HTMLElement).closest("[data-piece-glyph]")) return;
      for (const attr of ["aria-label", "title"]) {
        const value = el.getAttribute(attr) ?? "";
        if (han.test(value)) found.push(`${attr}: ${value}`);
      }
    });
    return found;
  });
}

async function chooseLocale(page: Page, locale: "zh-Hant" | "en" | "ja" | "ko") {
  await page.getByTestId("language-switch").selectOption(locale);
}

test("Japanese and Korean switching persists and covers hub, puzzles, and boards", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "多棋類遊戲平台" })).toBeVisible();
  await expect(page.getByTestId("language-switch")).toHaveValue("zh-Hant");

  await chooseLocale(page, "ja");
  await expect(page.getByRole("heading", { name: "ボードゲーム集" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.getByTestId("game-card-xiangqi")).toContainText("シャンチー");
  await page.getByTestId("tutorial-go").click();
  await expect(page.getByTestId("tutorial-dialog")).toContainText("囲碁");
  await page.getByTestId("tutorial-close").click();

  await page.getByTestId("play-pvp-xiangqi").click();
  await expect(page.getByTestId("xiangqi-board")).toBeVisible();
  await expect(page.getByRole("button", { name: "待った" })).toBeVisible();
  await expect(page.getByTestId("piece-red-general")).toHaveText("帥");
  await expect(page.locator(".side-panel")).toContainText("車は縦横に");

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-2048").click();
  await expect(page.getByTestId("2048-board")).toBeVisible();
  await expect(page.getByTestId("2048-new")).toHaveText("新しいゲーム");
  await expect(page.getByTestId("2048-status")).toContainText("同じ数字は合体します");

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-tetris").click();
  await expect(page.getByTestId("tetris-board")).toBeVisible();
  await expect(page.getByTestId("tetris-pause")).toHaveText("一時停止");
  await expect(page.getByRole("heading", { name: "テトリス" })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("game-home")).toBeVisible();
  await expect(page.getByTestId("language-switch")).toHaveValue("ja");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");

  await chooseLocale(page, "ko");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.getByRole("heading", { name: "보드게임 모음" })).toBeVisible();
  await expect(page.getByTestId("game-card-gomoku")).toContainText("오목");

  await page.getByTestId("play-pvp-gomoku").click();
  await expect(page.getByTestId("gomoku-board")).toBeVisible();
  await expect(page.getByTestId("rule-freestyle")).toHaveText("자유 규칙");
  expect(await hanOutsideGlyphs(page, ".game-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-minesweeper").click();
  await expect(page.getByTestId("minesweeper-board")).toBeVisible();
  await expect(page.getByTestId("mine-beginner")).toHaveText("초급");
  expect(await hanOutsideGlyphs(page, ".puzzle-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-pvp-chess").click();
  await expect(page.getByTestId("chess-board")).toBeVisible();
  await expect(page.getByRole("button", { name: "무르기" })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("game-home")).toBeVisible();
  await expect(page.getByTestId("language-switch")).toHaveValue("ko");
  await chooseLocale(page, "zh-Hant");
  await expect(page.getByRole("heading", { name: "多棋類遊戲平台" })).toBeVisible();
});

test("switching locale keeps an in-progress Xiangqi save readable", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("play-pvp-xiangqi").click();
  await expect(page.getByTestId("xiangqi-board")).toBeVisible();
  await page.locator(".cell").nth(7 * 9 + 1).click();
  await page.locator(".cell").nth(7 * 9 + 4).click();
  await expect(page.locator(".move-history-container")).toContainText("炮八平五");

  await chooseLocale(page, "ja");
  await expect(page.getByRole("button", { name: "待った" })).toBeVisible();
  await expect(page.locator(".move-history-container")).toContainText("砲 8 横へ 5");

  await chooseLocale(page, "ko");
  await expect(page.getByRole("button", { name: "무르기" })).toBeVisible();
  await expect(page.locator(".move-history-container")).toContainText("포 8 횡 5");
});
