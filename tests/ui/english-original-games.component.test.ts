import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createElement, type ReactElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { I18nProvider } from "../../src/i18n";
import { XiangqiBoard } from "../../src/ui/XiangqiBoard";
import { GomokuBoard } from "../../src/ui/components/GomokuBoard";
import { BanqiBoard } from "../../src/ui/components/BanqiBoard";
import { ReversiBoard } from "../../src/ui/components/ReversiBoard";
import { ConnectFourBoard } from "../../src/ui/components/ConnectFourBoard";
import { ChineseCheckersBoard } from "../../src/ui/components/ChineseCheckersBoard";
import { JungleBoard } from "../../src/ui/components/JungleBoard";
import { Game2048Board } from "../../src/ui/puzzles/Game2048Board";
import { MinesweeperBoard } from "../../src/ui/puzzles/MinesweeperBoard";
import { SudokuBoard } from "../../src/ui/puzzles/SudokuBoard";
import { MemoryBoard } from "../../src/ui/puzzles/MemoryBoard";
import { WordleBoard } from "../../src/ui/puzzles/WordleBoard";
import { TetrisBoard } from "../../src/ui/arcade/TetrisBoard";
import { SnakeBoard } from "../../src/ui/arcade/SnakeBoard";
import { BreakoutBoard } from "../../src/ui/arcade/BreakoutBoard";
import { PongBoard } from "../../src/ui/arcade/PongBoard";

const HAN = /[\u4e00-\u9fff]/;

function hanOutsideGlyphs(root: ParentNode): string[] {
  const found: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (parent?.closest("[data-piece-glyph]")) continue;
    const text = walker.currentNode.textContent ?? "";
    if (HAN.test(text)) found.push(text.trim());
  }
  root.querySelectorAll<HTMLElement>("[aria-label], [title]").forEach((el) => {
    if (el.closest("[data-piece-glyph]")) return;
    for (const attr of ["aria-label", "title"] as const) {
      const value = el.getAttribute(attr) ?? "";
      if (HAN.test(value)) found.push(`${attr}: ${value}`);
    }
  });
  return found;
}

function renderEn(node: ReactElement) {
  window.localStorage.setItem("mbg-locale", "en");
  return render(createElement(I18nProvider, null, node));
}

describe("original games in English", () => {
  beforeEach(() => {
    window.localStorage.clear();
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  const cases: { name: string; node: ReactElement; english: string }[] = [
    { name: "xiangqi", node: createElement(XiangqiBoard), english: "Chariots move" },
    { name: "gomoku", node: createElement(GomokuBoard), english: "Freestyle" },
    { name: "banqi", node: createElement(BanqiBoard), english: "first flip" },
    { name: "reversi", node: createElement(ReversiBoard), english: "Black 2" },
    { name: "connect4", node: createElement(ConnectFourBoard), english: "Red moves first" },
    { name: "chinese-checkers", node: createElement(ChineseCheckersBoard), english: "opposite corner" },
    { name: "jungle", node: createElement(JungleBoard), english: "enemy den" },
    { name: "2048", node: createElement(Game2048Board), english: "Matching numbers merge" },
    { name: "minesweeper", node: createElement(MinesweeperBoard), english: "Beginner" },
    { name: "sudoku", node: createElement(SudokuBoard), english: "Choose a cell" },
    { name: "memory", node: createElement(MemoryBoard), english: "Flip two cards" },
    { name: "wordle", node: createElement(WordleBoard), english: "Today" },
    { name: "tetris", node: createElement(TetrisBoard), english: "hard-drops" },
    { name: "snake", node: createElement(SnakeBoard), english: "Food makes you longer" },
    { name: "breakout", node: createElement(BreakoutBoard), english: "press Space to serve" },
    { name: "pong", node: createElement(PongBoard), english: "First to 7" },
  ];

  it.each(cases)("$name has English chrome and no leftover Chinese outside piece glyphs", ({ node, english }) => {
    const view = renderEn(node);
    expect(view.container.textContent).toContain(english);
    expect(hanOutsideGlyphs(view.container)).toEqual([]);
  });

  it("keeps Xiangqi and Jungle piece faces, and Banqi's traditional characters", () => {
    const view = renderEn(createElement(XiangqiBoard));
    expect(screen.getByTestId("piece-red-general").textContent).toBe("帥");
    expect(screen.getByTestId("piece-black-general").textContent).toBe("將");
    cleanup();
    renderEn(createElement(JungleBoard));
    const tiger = screen.getByRole("button", { name: "0-0 black tiger" });
    expect(tiger.querySelector("[data-piece-glyph]")?.textContent).toBe("虎");
    cleanup();
    renderEn(createElement(BanqiBoard));
    const glyph = document.querySelector("[data-piece-glyph]");
    expect(glyph?.textContent).toMatch(/[帥將仕士相象俥車傌馬炮包兵卒]|🀄/);
  });
});

describe("original games stay Traditional Chinese by default", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("still shows the existing Xiangqi wording", () => {
    render(createElement(XiangqiBoard));
    expect(document.body.textContent).toContain("規則說明 (Rules)");
    expect(document.body.textContent).toContain("楚河　　漢界");
    expect(screen.getByTestId("piece-red-general").textContent).toBe("帥");
    expect(screen.getByRole("button", { name: "悔棋" })).toBeTruthy();
    expect(screen.getByText("尚未落子")).toBeTruthy();
  });
});
