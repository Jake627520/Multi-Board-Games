import { expect, test } from "@playwright/test";

const GAMES = ["chess", "go", "junqi"] as const;

test.describe("milestone 4 hub", () => {
  test("switches the shell to English and opens a tutorial", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "多棋類遊戲平台" })).toBeVisible();
    await page.getByTestId("language-switch").selectOption("en");
    await expect(page.getByRole("heading", { name: "Multi Board Games" })).toBeVisible();
    await page.getByTestId("tutorial-chess").click();
    await expect(page.getByTestId("tutorial-dialog")).toContainText("Chess");
    await page.getByTestId("tutorial-close").click();
    await page.getByTestId("language-switch").selectOption("zh-Hant");
  });

  test("starts a dated daily puzzle", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("play-daily-2048").click();
    await expect(page.getByTestId("2048-board")).toBeVisible();
    await expect(page.getByTestId("daily-banner")).toBeVisible();
  });

  test.describe("new boards at 390px", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    for (const id of GAMES) {
      test(`${id} opens without horizontal scrolling`, async ({ page }) => {
        await page.goto("/");
        await page.getByTestId(`play-pvp-${id}`).scrollIntoViewIfNeeded();
        await page.getByTestId(`play-pvp-${id}`).click();
        await expect(page.getByTestId(`${id}-board`)).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
        expect(overflow).toBe(false);
      });
    }
  });
});

test("serves a manifest and keeps the shell after the service worker is offline", async ({ page, context, browserName }) => {
  await page.goto("/");
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel="manifest"]')?.getAttribute("href");
    if (!href) return null;
    const response = await fetch(href);
    return { ok: response.ok, body: await response.json() };
  });
  expect(manifest?.ok).toBe(true);
  expect(manifest?.body.start_url).toBe("./");
  expect(manifest?.body.scope).toBe("./");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 15000 });
  await context.setOffline(true);
  if (browserName === "webkit") {
    // Linux WebKit aborts an offline navigation inside the driver. Read the worker cache instead.
    const served = await page.evaluate(async () => {
      const name = (await caches.keys()).find((key) => key.startsWith("mbg-"));
      if (!name) return { html: false, script: false, count: 0 };
      const cache = await caches.open(name);
      const keys = await cache.keys();
      const urls = keys.map((request) => request.url);
      const htmlUrl = urls.find((url) => url.endsWith("/index.html"));
      const scriptUrl = urls.find((url) => /\/assets\/index-[^/]+\.js$/.test(url));
      const html = htmlUrl ? await (await cache.match(htmlUrl))?.text() : "";
      const script = scriptUrl ? await (await cache.match(scriptUrl))?.text() : "";
      return {
        html: Boolean(html?.includes('id="root"')),
        script: Boolean(script?.includes("__vite__mapDeps")),
        count: keys.length,
      };
    });
    expect(served.html).toBe(true);
    expect(served.script).toBe(true);
    expect(served.script).toBe(true);
    expect(served.count).toBeGreaterThan(5);
    return;
  }
  await page.reload();
  await expect(page.getByTestId("game-home")).toBeVisible({ timeout: 15000 });
});
