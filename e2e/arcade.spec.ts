import { expect, test, type Page } from "@playwright/test";

async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

test.describe("Arcade games", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("sound mute and volume persist across reload", async ({ page }) => {
    await page.goto("/");
    const mute = page.getByTestId("sound-mute");
    await expect(mute).toHaveAttribute("aria-pressed", "false");
    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "true");
    const volume = page.getByTestId("sound-volume");
    await volume.fill("15");
    await page.reload();
    await expect(page.getByTestId("sound-mute")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("sound-volume")).toHaveValue("15");
  });

  test("Tetris moves, pauses, resumes, clears a practice line, and restores that score", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".game-card")).toHaveCount(16);
    await page.getByTestId("play-solo-tetris").click();
    const board = page.getByTestId("tetris-board");
    await expect(board).toBeVisible();
    await page.getByTestId("tetris-rotate-ccw").click();
    await page.getByTestId("tetris-hold").click();
    await expect(page.getByTestId("tetris-held")).toHaveAttribute("data-piece", /^[IOTSZJL]$/);
    expect(await hasHorizontalScroll(page)).toBe(false);
    const before = await board.getAttribute("data-detail");
    await page.getByTestId("tetris-right").click();
    await expect(board).not.toHaveAttribute("data-detail", before ?? "");

    await page.getByTestId("tetris-pause").click();
    await expect(board).toHaveAttribute("data-phase", "paused");
    const frozen = await board.getAttribute("data-detail");
    await page.waitForTimeout(1000);
    await expect(board).toHaveAttribute("data-detail", frozen ?? "");
    await page.getByTestId("tetris-pause").click();
    await expect(board).toHaveAttribute("data-phase", "playing");
    await expect.poll(async () => board.getAttribute("data-detail"), { timeout: 2_500 }).not.toBe(frozen);

    await page.getByTestId("tetris-practice").click();
    await page.getByTestId("tetris-drop").click();
    await expect(board).toHaveAttribute("data-score", "104");
    await page.getByTestId("back-to-home").click();
    await page.getByTestId("resume-game-tetris").click();
    await expect(board).toHaveAttribute("data-score", "104");

    await page.getByTestId("back-to-home").click();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByTestId("play-pvp-tetris").click();
    await expect(board).toHaveAttribute("data-mode", "versus");
    const versus = await board.getAttribute("data-detail");
    await page.getByTestId("tetris-p2-right").click();
    await expect(board).not.toHaveAttribute("data-detail", versus ?? "");
  });

  test("Snake turns, pauses, resumes, eats, and hits a wall", async ({ page }) => {
    test.setTimeout(20_000);
    await page.goto("/");
    await page.getByTestId("play-solo-snake").click();
    const board = page.getByTestId("snake-board");
    await expect(board).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.getByTestId("snake-up").click();
    await expect(board).toHaveAttribute("data-detail", /:up/);
    await page.getByTestId("snake-new").click();
    await expect(board).toHaveAttribute("data-detail", /:right/);
    await page.getByTestId("snake-pause").click();
    const frozen = await board.getAttribute("data-detail");
    await page.waitForTimeout(500);
    await expect(board).toHaveAttribute("data-detail", frozen ?? "");
    await page.getByTestId("snake-pause").click();
    await expect.poll(async () => board.getAttribute("data-score"), { timeout: 8_000 }).toBe("1");
    await expect.poll(async () => board.getAttribute("data-phase"), { timeout: 8_000 }).toBe("over");
    await expect(page.getByTestId("snake-status")).toContainText("撞上了");
  });

  test("Breakout launches, pauses, resumes, and scores a brick", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("play-solo-breakout").click();
    const board = page.getByTestId("breakout-board");
    await expect(board).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.getByTestId("breakout-launch").click();
    await page.getByTestId("breakout-pause").click();
    await expect(board).toHaveAttribute("data-phase", "paused");
    const frozen = await board.getAttribute("data-detail");
    await page.waitForTimeout(350);
    await expect(board).toHaveAttribute("data-detail", frozen ?? "");
    await page.getByTestId("breakout-pause").click();
    await expect.poll(async () => board.getAttribute("data-detail"), { timeout: 2_000 }).not.toBe(frozen);
    await expect.poll(async () => board.getAttribute("data-score"), { timeout: 8_000 }).not.toBe("0");
  });

  test("Pong scores with two players, pauses, and the computer paddle moves", async ({ page }) => {
    test.setTimeout(20_000);
    await page.goto("/");
    await page.getByTestId("play-pvp-pong").click();
    const board = page.getByTestId("pong-board");
    await expect(board).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(700);
    await page.keyboard.up("ArrowUp");
    await page.getByTestId("pong-launch").click();
    await page.getByTestId("pong-pause").click();
    const frozen = await board.getAttribute("data-detail");
    await page.waitForTimeout(350);
    await expect(board).toHaveAttribute("data-detail", frozen ?? "");
    await page.getByTestId("pong-pause").click();
    await expect.poll(async () => board.getAttribute("data-score"), { timeout: 8_000 }).toBe("1-0");

    await page.getByTestId("back-to-home").click();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByTestId("play-pve-pong").click();
    await expect(board).toHaveAttribute("data-mode", "pve");
    await expect(page.getByTestId("pong-right-up")).toHaveCount(0);
    const rightY = async () => (await board.getAttribute("data-detail"))?.split(";")[1] ?? "";
    const beforeY = await rightY();
    await page.getByTestId("pong-launch").click();
    await expect.poll(rightY, { timeout: 4_000 }).not.toBe(beforeY);
  });
});
