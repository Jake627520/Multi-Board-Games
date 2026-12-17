import { expect, test, type Page } from "@playwright/test";
import { answerForSeed, scoreGuess } from "../src/games/wordle/engine";

async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

test.describe("Puzzle and casual games", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("2048: suggestion, undo, and resume. The run is not played to 2048", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".game-card")).toHaveCount(19);
    await expect(page.getByTestId("play-pve-2048")).toHaveCount(0);
    const solo = page.getByTestId("play-solo-2048");
    await expect(solo).toBeVisible();
    expect((await solo.boundingBox())?.height).toBeGreaterThanOrEqual(44);

    await solo.click();
    await expect(page.getByTestId("2048-board")).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    const before = await page.getByTestId("tile-0").innerText();
    await page.getByTestId("2048-suggest").click();
    await expect(page.getByTestId("2048-undo")).toBeEnabled();
    await page.getByTestId("2048-undo").click();
    await expect(page.getByTestId("tile-0")).toHaveText(before);
    await page.getByTestId("2048-left").click();
    await page.getByTestId("2048-suggest").click();
    await page.getByTestId("back-to-home").click();
    await page.getByTestId("resume-game-2048").click();
    await expect(page.getByTestId("2048-board")).toBeVisible();
    await expect(page.getByTestId("2048-undo")).toBeEnabled();
  });

  test("Minesweeper is finished from the beginner board by hints", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    await page.getByTestId("play-solo-minesweeper").click();
    await expect(page.getByTestId("minesweeper-board")).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.getByTestId("mine-flag-mode").click();
    await page.getByTestId("mine-8-0").click();
    await expect(page.getByTestId("mine-8-0")).toHaveText("旗");
    await page.getByTestId("mine-8-0").click();
    await page.getByTestId("mine-flag-mode").click();
    await page.getByTestId("mine-0-0").click();
    await expect(page.getByTestId("mine-0-0")).toHaveClass(/open/);
    for (let step = 0; step < 120; step += 1) {
      const status = await page.getByTestId("mine-status").innerText();
      if (status.includes("全部安全格")) break;
      await page.getByTestId("mine-hint").click();
    }
    await expect(page.getByTestId("mine-status")).toContainText("全部安全格");
    await expect(page.getByTestId("puzzle-stats")).toContainText("勝");
  });

  test("Sudoku notes, check, and hint solve the puzzle", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    await page.getByTestId("play-solo-sudoku").click();
    await expect(page.getByTestId("sudoku-board")).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    const empty = page.locator(".sudoku-cell:not(.given)").first();
    await empty.click();
    await page.getByTestId("sudoku-notes").click();
    await page.getByTestId("sudoku-digit-5").click();
    await expect(empty).toContainText("5");
    await page.getByTestId("sudoku-notes").click();
    await page.getByTestId("sudoku-check").click();
    for (let step = 0; step < 70; step += 1) {
      const status = await page.getByTestId("sudoku-status").innerText();
      if (status.includes("正解")) break;
      await page.getByTestId("sudoku-hint").click();
    }
    await expect(page.getByTestId("sudoku-status")).toContainText("正解");
  });

  test("Memory intro is played through to a finish, including two-player", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("play-pvp-memory").click();
    await expect(page.getByTestId("memory-board")).toBeVisible();
    await expect(page.getByTestId("memory-score")).toContainText("甲");
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.getByTestId("memory-size-intro").click();

    const known = new Map<string, number>();
    for (let turn = 0; turn < 12; turn += 1) {
      const status = await page.getByTestId("memory-status").innerText();
      if (/完成|勝|平手/.test(status)) break;
      const ids = await page.locator('.memory-card[data-face="down"]').evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-testid") ?? ""),
      );
      const knownIndexes = new Set(known.values());
      const first = ids.find((id) => !knownIndexes.has(Number(id.replace("card-", "")))) ?? ids[0];
      if (!first) break;
      await page.getByTestId(first).click();
      const symbol = (await page.getByTestId(first).innerText()).trim();
      const partner = known.get(symbol);
      if (partner !== undefined && `card-${partner}` !== first) {
        await page.getByTestId(`card-${partner}`).click();
        known.delete(symbol);
        continue;
      }
      known.set(symbol, Number(first.replace("card-", "")));
      const second = ids.find((id) => id !== first && !knownIndexes.has(Number(id.replace("card-", ""))));
      if (!second) break;
      await page.getByTestId(second).click();
      const other = (await page.getByTestId(second).innerText()).trim();
      if (other === symbol) known.delete(symbol);
      else {
        known.set(other, Number(second.replace("card-", "")));
        await expect(page.locator('.memory-card[data-face="up"]')).toHaveCount(0);
      }
    }
    await expect(page.getByTestId("memory-status")).toContainText(/完成|勝|平手/);
  });

  test("Wordle scores a repeated letter and the practice word is solved", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("play-solo-wordle").click();
    await expect(page.getByTestId("wordle-board")).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.getByTestId("wordle-practice").click();
    const answer = answerForSeed(1);
    const probe = answer === "eerie" ? "apple" : "eerie";
    for (const letter of probe) await page.getByTestId(`key-${letter}`).click();
    await page.getByTestId("wordle-enter").click();
    const marks = scoreGuess(answer, probe);
    for (let index = 0; index < 5; index += 1) {
      await expect(page.getByTestId(`wordle-0-${index}`)).toHaveAttribute("data-mark", marks[index] ?? "");
    }
    for (const letter of answer) await page.getByTestId(`key-${letter}`).click();
    await page.getByTestId("wordle-enter").click();
    await expect(page.getByTestId("wordle-status")).toContainText("猜中了");
  });
});
