import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../../src/App";
import { hasAutosave } from "../../src/core/persistence/autosave";
import { hasPuzzleProgress } from "../../src/core/puzzle/storage";
import { waitForBoard } from "./wait-for-board";

describe("puzzle hub", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("lists the five puzzle games without a computer opponent", () => {
    window.localStorage.clear();
    render(createElement(App));
    expect(document.querySelectorAll(".game-card")).toHaveLength(12);
    expect(screen.getByTestId("play-solo-2048").textContent).toContain("開始");
    expect(screen.queryByTestId("play-pve-2048")).toBeNull();
    expect(screen.queryByTestId("play-pve-sudoku")).toBeNull();
    expect(screen.getByTestId("play-solo-memory").textContent).toContain("單人");
    expect(screen.getByTestId("play-pvp-memory").textContent).toContain("雙人");
    expect(screen.getByTestId("play-pvp-xiangqi").textContent).toContain("雙人對戰");
  });

  it("suggests a 2048 move, undoes it, and offers resume without a board-game autosave", async () => {
    window.localStorage.clear();
    render(createElement(App));
    fireEvent.click(screen.getByTestId("play-solo-2048"));
    await waitForBoard("2048");
    fireEvent.click(screen.getByTestId("2048-suggest"));
    expect((screen.getByTestId("2048-undo") as HTMLButtonElement).disabled).toBe(false);
    expect(hasPuzzleProgress("2048")).toBe(true);
    expect(hasAutosave("2048")).toBe(false);
    fireEvent.click(screen.getByTestId("2048-undo"));
    expect(hasPuzzleProgress("2048")).toBe(false);
    fireEvent.click(screen.getByTestId("2048-suggest"));
    fireEvent.click(screen.getByTestId("back-to-home"));
    fireEvent.click(screen.getByTestId("resume-game-2048"));
    await waitForBoard("2048");
    expect((screen.getByTestId("2048-undo") as HTMLButtonElement).disabled).toBe(false);
  });
});
