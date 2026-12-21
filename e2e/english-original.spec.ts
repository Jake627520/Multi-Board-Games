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

test("English mode translates original board, puzzle, and arcade games", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/");
  await page.getByTestId("language-switch").selectOption("en");
  await expect(page.getByRole("heading", { name: "Multi Board Games" })).toBeVisible();

  await page.getByTestId("play-pvp-xiangqi").click();
  await expect(page.getByTestId("xiangqi-board")).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await expect(page.getByTestId("piece-red-general")).toHaveText("帥");
  await expect(page.locator(".side-panel")).toContainText("Chariots move");
  await expect(page.locator(".side-panel")).not.toContainText("規則說明");
  expect(await hanOutsideGlyphs(page, ".game-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-pvp-gomoku").click();
  await expect(page.getByTestId("gomoku-board")).toBeVisible();
  await expect(page.getByTestId("rule-freestyle")).toHaveText("Freestyle");
  expect(await hanOutsideGlyphs(page, ".game-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-2048").click();
  await expect(page.getByTestId("2048-board")).toBeVisible();
  await expect(page.getByTestId("2048-new")).toHaveText("New game");
  await expect(page.getByTestId("2048-status")).toContainText("Matching numbers merge");
  expect(await hanOutsideGlyphs(page, ".puzzle-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-minesweeper").click();
  await expect(page.getByTestId("minesweeper-board")).toBeVisible();
  await expect(page.getByTestId("mine-beginner")).toHaveText("Beginner");
  await expect(page.getByTestId("mine-flag-mode")).toHaveText("Flag");
  expect(await hanOutsideGlyphs(page, ".puzzle-layout")).toEqual([]);

  await page.getByTestId("back-to-home").click();
  await page.getByTestId("play-solo-tetris").click();
  await expect(page.getByTestId("tetris-board")).toBeVisible();
  await expect(page.getByTestId("tetris-pause")).toHaveText("Pause");
  await expect(page.getByTestId("tetris-status")).toContainText("hard-drops");
  expect(await hanOutsideGlyphs(page, ".puzzle-layout")).toEqual([]);

  await page.getByTestId("language-switch").selectOption("zh-Hant");
  await expect(page.getByRole("heading", { name: "俄羅斯方塊" })).toBeVisible();
  await expect(page.getByTestId("tetris-pause")).toHaveText("暫停");
});
