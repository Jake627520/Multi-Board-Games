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
import { ChessBoard } from "../../src/ui/components/ChessBoard";
import { GoBoard } from "../../src/ui/components/GoBoard";
import { JunqiBoard } from "../../src/ui/components/JunqiBoard";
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

function renderLocale(locale: "ja" | "ko", node: ReactElement) {
  window.localStorage.setItem("mbg-locale", locale);
  return render(createElement(I18nProvider, null, node));
}

const boards: { name: string; node: ReactElement; ja: string; ko: string }[] = [
  { name: "xiangqi", node: createElement(XiangqiBoard), ja: "車は縦横に", ko: "차는 가로나" },
  { name: "gomoku", node: createElement(GomokuBoard), ja: "自由ルール", ko: "자유 규칙" },
  { name: "banqi", node: createElement(BanqiBoard), ja: "最初にめくった", ko: "처음 뒤집은" },
  { name: "reversi", node: createElement(ReversiBoard), ja: "黒 2", ko: "흑 2" },
  { name: "connect4", node: createElement(ConnectFourBoard), ja: "赤が先手", ko: "빨강이 선수" },
  { name: "chinese-checkers", node: createElement(ChineseCheckersBoard), ja: "向かいの角", ko: "맞은편 모서리" },
  { name: "jungle", node: createElement(JungleBoard), ja: "相手の巣", ko: "상대 굴" },
  { name: "chess", node: createElement(ChessBoard), ja: "待った", ko: "무르기" },
  { name: "go", node: createElement(GoBoard), ja: "パス", ko: "패스" },
  { name: "junqi", node: createElement(JunqiBoard), ja: "ランダム配置", ko: "무작위 배치" },
  { name: "2048", node: createElement(Game2048Board), ja: "同じ数字は合体します", ko: "같은 숫자는 합쳐집니다" },
  { name: "minesweeper", node: createElement(MinesweeperBoard), ja: "初級", ko: "초급" },
  { name: "sudoku", node: createElement(SudokuBoard), ja: "マスを選び", ko: "칸을 고른" },
  { name: "memory", node: createElement(MemoryBoard), ja: "同じ絵の札", ko: "같은 그림" },
  { name: "wordle", node: createElement(WordleBoard), ja: "今日", ko: "오늘" },
  { name: "tetris", node: createElement(TetrisBoard), ja: "ハードドロップ", ko: "하드 드롭" },
  { name: "snake", node: createElement(SnakeBoard), ja: "餌を食べると", ko: "먹이를 먹으면" },
  { name: "breakout", node: createElement(BreakoutBoard), ja: "スペースでサーブ", ko: "스페이스로 서브" },
  { name: "pong", node: createElement(PongBoard), ja: "先に7点", ko: "먼저 7점" },
];

describe("games in Japanese", () => {
  beforeEach(() => {
    window.localStorage.clear();
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it.each(boards)("$name shows Japanese chrome", ({ node, ja }) => {
    const view = renderLocale("ja", node);
    expect(view.container.textContent).toContain(ja);
    expect(view.container.textContent).not.toContain("尚未落子");
    expect(view.container.textContent).not.toContain("悔棋");
  });

  it("keeps traditional piece glyphs on Xiangqi, Jungle, Banqi, and Memory", () => {
    renderLocale("ja", createElement(XiangqiBoard));
    expect(screen.getByTestId("piece-red-general").textContent).toBe("帥");
    cleanup();
    renderLocale("ja", createElement(JungleBoard));
    expect(screen.getByRole("button", { name: "0-0 black 虎" }).querySelector("[data-piece-glyph]")?.textContent).toBe("虎");
    cleanup();
    renderLocale("ja", createElement(BanqiBoard));
    expect(document.querySelector("[data-piece-glyph]")?.textContent).toMatch(/[帥將仕士相象俥車傌馬炮包兵卒]|🀄/);
    cleanup();
    renderLocale("ja", createElement(MemoryBoard));
    expect(document.querySelector("[data-piece-glyph], .memory-card")).toBeTruthy();
  });
});

describe("games in Korean", () => {
  beforeEach(() => {
    window.localStorage.clear();
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it.each(boards)("$name shows Korean chrome and no leftover Chinese outside piece glyphs", ({ node, ko }) => {
    const view = renderLocale("ko", node);
    expect(view.container.textContent).toContain(ko);
    expect(hanOutsideGlyphs(view.container)).toEqual([]);
  });

  it("keeps traditional piece glyphs while translating Korean labels", () => {
    renderLocale("ko", createElement(XiangqiBoard));
    expect(screen.getByTestId("piece-red-general").textContent).toBe("帥");
    cleanup();
    renderLocale("ko", createElement(JungleBoard));
    const tiger = screen.getByRole("button", { name: "0-0 black 호랑이" });
    expect(tiger.querySelector("[data-piece-glyph]")?.textContent).toBe("虎");
  });
});
