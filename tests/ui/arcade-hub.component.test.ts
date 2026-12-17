import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../src/App";
import { hasAutosave } from "../../src/core/persistence/autosave";
import { hasPuzzleProgress } from "../../src/core/puzzle/storage";
import { hasArcadeProgress } from "../../src/core/realtime/storage";
import { listSaves } from "../../src/core/persistence/local-storage";
import { waitForBoard } from "./wait-for-board";

describe("arcade hub", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  beforeEach(() => {
    // jsdom logs a not-implemented warning if a canvas asks for 2d.
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  });

  it("offers solo and two-player arcade games without a computer opponent, and Pong against the computer", () => {
    window.localStorage.clear();
    render(createElement(App));
    expect(document.querySelectorAll(".game-card")).toHaveLength(19);
    expect(screen.getByTestId("play-solo-tetris").textContent).toContain("開始");
    expect(screen.getByTestId("play-pvp-tetris").textContent).toContain("雙人");
    expect(screen.queryByTestId("play-pve-tetris")).toBeNull();
    expect(screen.queryByTestId("play-pvp-breakout")).toBeNull();
    expect(screen.queryByTestId("play-pve-snake")).toBeNull();
    expect(screen.queryByTestId("play-solo-pong")).toBeNull();
    expect(screen.getByTestId("play-pvp-pong").textContent).toContain("雙人");
    expect(screen.getByTestId("play-pve-pong").textContent).toContain("對戰電腦");
  });

  it("pauses Tetris and resumes it from home without a board-game or puzzle save", async () => {
    window.localStorage.clear();
    render(createElement(App));
    fireEvent.click(screen.getByTestId("play-solo-tetris"));
    const board = await waitForBoard("tetris");
    fireEvent.click(screen.getByTestId("tetris-pause"));
    expect(screen.getByTestId("tetris-status").textContent).toContain("已暫停");
    expect(board.dataset.phase).toBe("paused");
    expect(hasArcadeProgress("tetris")).toBe(true);
    expect(hasAutosave("tetris")).toBe(false);
    expect(hasPuzzleProgress("tetris")).toBe(false);
    expect(listSaves("tetris")).toEqual([]);
    fireEvent.click(screen.getByTestId("back-to-home"));
    fireEvent.click(screen.getByTestId("resume-game-tetris"));
    await waitForBoard("tetris");
    await waitFor(() => {
      expect(screen.getByTestId("tetris-board").dataset.phase).toBe("paused");
    });
    expect(screen.getByTestId("tetris-status").textContent).toContain("已暫停");
  });
});
