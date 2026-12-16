import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConnectFourBoard } from "../../src/ui/components/ConnectFourBoard";
import { ChineseCheckersBoard } from "../../src/ui/components/ChineseCheckersBoard";
import { JungleBoard } from "../../src/ui/components/JungleBoard";
import { clickCell, renderedMoveCount } from "./board-persistence-helpers";

describe("New turn-based boards", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("drops a Connect Four disc", () => {
    render(createElement(ConnectFourBoard));
    expect(screen.getByTestId("connect4-board")).toBeTruthy();
    clickCell(5, 3);
    expect(renderedMoveCount()).toBe(1);
    expect(screen.getByRole("button", { name: "5-3 red" })).toBeTruthy();
  });

  it("lets Connect Four Level 1 answer", async () => {
    render(createElement(ConnectFourBoard));
    fireEvent.click(screen.getByTestId("mode-pve"));
    clickCell(5, 3);
    await waitFor(() => expect(renderedMoveCount()).toBe(2), { timeout: 5000 });
  });

  it("steps a Chinese Checkers marble", () => {
    render(createElement(ChineseCheckersBoard));
    expect(screen.getByTestId("chinese-checkers-board")).toBeTruthy();
    clickCell(13, 0);
    clickCell(12, 4);
    expect(renderedMoveCount()).toBe(1);
    expect(screen.getByRole("button", { name: "12-4 red" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "悔棋" }));
    expect(renderedMoveCount()).toBe(0);
  });

  it("moves a Jungle tiger", () => {
    render(createElement(JungleBoard));
    expect(screen.getByTestId("jungle-board")).toBeTruthy();
    clickCell(0, 0);
    clickCell(1, 0);
    expect(renderedMoveCount()).toBe(1);
    expect(screen.getByRole("button", { name: "1-0 black 虎" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "悔棋" }));
    expect(renderedMoveCount()).toBe(0);
    expect(screen.getByRole("button", { name: "0-0 black 虎" })).toBeTruthy();
  });
});
