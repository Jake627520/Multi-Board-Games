import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../../src/App";
import type { GameEngine } from "../../src/core/game/types";
import { PluginRegistry } from "../../src/core/plugin/registry";
import { createXiangqiEngine } from "../../src/games/xiangqi/engine";
import { xiangqiManifest } from "../../src/games/xiangqi/manifest";
import { gomokuManifest } from "../../src/games/gomoku/manifest";
import { banqiManifest } from "../../src/games/banqi/manifest";
import { waitForBoard } from "./wait-for-board";

function asEngine<State, Move, ViewState>(
  engine: GameEngine<State, Move, ViewState>,
): GameEngine<unknown, unknown, unknown> {
  return engine as GameEngine<unknown, unknown, unknown>;
}

function registryWithFailingGomoku(): PluginRegistry {
  const registry = new PluginRegistry();
  registry.register({
    manifest: xiangqiManifest,
    load: () =>
      import("../../src/games/xiangqi/engine").then((module) => asEngine(module.createXiangqiEngine())),
  });
  registry.register({
    manifest: gomokuManifest,
    load: () => Promise.reject(new Error("gomoku boom")),
  });
  registry.register({
    manifest: banqiManifest,
    load: () => import("../../src/games/banqi/engine").then((module) => asEngine(module.createBanqiEngine())),
  });
  return registry;
}

describe("single-game load failure", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("shows the failed game and still opens another game", async () => {
    render(createElement(App, { pluginRegistry: registryWithFailingGomoku() }));

    expect(screen.getByTestId("game-card-xiangqi").textContent).toContain("中國象棋");
    expect(screen.getByTestId("game-card-gomoku").textContent).toContain("五子棋");
    expect(screen.getByTestId("game-card-banqi").textContent).toContain("暗棋");

    fireEvent.click(screen.getByTestId("play-pvp-gomoku"));
    const alert = await screen.findByTestId("plugin-load-error");
    expect(alert.textContent).toContain("五子棋 無法載入");
    expect(screen.getByTestId("plugin-load-error-message").textContent).toBe("gomoku boom");
    expect(screen.queryByTestId("gomoku-board")).toBeNull();
    expect(screen.getByTestId("back-to-home")).toBeTruthy();

    fireEvent.click(screen.getByTestId("plugin-load-home"));
    expect(await screen.findByTestId("game-home")).toBeTruthy();

    fireEvent.click(screen.getByTestId("play-pvp-xiangqi"));
    expect(await waitForBoard("xiangqi")).toBeTruthy();
    expect(screen.queryByTestId("plugin-load-error")).toBeNull();
  });

  it("retries a failed game without leaving the shell", async () => {
    let calls = 0;
    const registry = new PluginRegistry();
    registry.register({
      manifest: xiangqiManifest,
      load: () => {
        calls += 1;
        if (calls === 1) return Promise.reject(new Error("not yet"));
        return Promise.resolve(asEngine(createXiangqiEngine()));
      },
    });
    registry.register({
      manifest: gomokuManifest,
      load: () => Promise.resolve(asEngine(createXiangqiEngine())),
    });
    registry.register({
      manifest: banqiManifest,
      load: () => Promise.resolve(asEngine(createXiangqiEngine())),
    });

    render(createElement(App, { pluginRegistry: registry }));
    fireEvent.click(screen.getByTestId("play-pvp-xiangqi"));
    expect(await screen.findByTestId("plugin-load-error")).toBeTruthy();
    expect(screen.queryByTestId("game-home")).toBeNull();

    fireEvent.click(screen.getByTestId("plugin-load-retry"));
    expect(await waitForBoard("xiangqi")).toBeTruthy();
    expect(calls).toBe(2);
  });
});
