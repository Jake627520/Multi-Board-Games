import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReversiBoard } from "../../src/ui/components/ReversiBoard";
import {
  clickCell,
  getCell,
  loadFirstSave,
  moveHistoryHeaderText,
  renderedMoveCount,
  replayButton,
  saveCurrentGame,
} from "./board-persistence-helpers";

describe("ReversiBoard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("opens on the standard position and rejects a square that flips nothing", () => {
    render(createElement(ReversiBoard));

    expect(screen.getByTestId("reversi-board")).toBeTruthy();
    expect(screen.getByTestId("reversi-score").textContent).toContain("黑子 2");
    expect(screen.getByTestId("reversi-score").textContent).toContain("白子 2");
    expect(getCell(3, 3).getAttribute("aria-label")).toBe("3-3 white");
    expect(getCell(3, 4).getAttribute("aria-label")).toBe("3-4 black");
    expect(getCell(3, 2).classList.contains("legal")).toBe(true);
    expect(getCell(0, 0).classList.contains("legal")).toBe(false);

    clickCell(0, 0);
    expect(renderedMoveCount()).toBe(0);

    clickCell(3, 2);
    expect(renderedMoveCount()).toBe(1);
    expect(moveHistoryHeaderText()).toContain("c4");
    expect(getCell(3, 2).getAttribute("aria-label")).toBe("3-2 black");
    expect(getCell(3, 3).getAttribute("aria-label")).toBe("3-3 black");
    expect(screen.getByTestId("reversi-score").textContent).toContain("黑子 4");
    expect(screen.getByTestId("reversi-score").textContent).toContain("白子 1");
  });

  it("keeps the move list through save, load, undo, and replay", () => {
    render(createElement(ReversiBoard));

    clickCell(3, 2);
    clickCell(2, 4);

    expect(renderedMoveCount()).toBe(2);
    expect(moveHistoryHeaderText()).toContain("對局步譜（2 步）");
    expect(replayButton().disabled).toBe(false);

    saveCurrentGame("黑白棋兩手");
    loadFirstSave();

    expect(getCell(3, 2).getAttribute("aria-label")).toBe("3-2 black");
    expect(renderedMoveCount()).toBe(2);
    expect(replayButton().disabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "悔棋" }));
    expect(renderedMoveCount()).toBe(1);
    expect(getCell(2, 4).getAttribute("aria-label")).toBe("2-4 可落子");

    fireEvent.click(replayButton());
    expect(screen.getByTestId("replay-controls")).toBeTruthy();
    expect(screen.getByTestId("replay-step-label").textContent).toBe("0 / 1 步");
  });

  it("plays a PvE reply and keeps the game when the difficulty changes", async () => {
    render(createElement(ReversiBoard));
    fireEvent.click(screen.getByTestId("mode-pve"));
    clickCell(3, 2);

    await waitFor(() => expect(renderedMoveCount()).toBe(2), { timeout: 5000 });
    const before = renderedMoveCount();
    fireEvent.click(screen.getByTestId("ai-level-2"));
    expect(renderedMoveCount()).toBe(before);
    expect(screen.getByTestId("ai-level-2").classList.contains("active")).toBe(true);
  });
});