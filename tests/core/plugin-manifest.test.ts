import { describe, expect, it } from "vitest";
import { PluginManifestError } from "../../src/core/plugin/errors";
import {
  IMPLEMENTED_RUNTIME_KINDS,
  PLUGIN_CAPABILITIES,
  RUNTIME_KINDS,
  validateManifest,
  type PluginManifest,
} from "../../src/core/plugin/manifest";
import { banqiManifest } from "../../src/games/banqi/manifest";
import { chineseCheckersManifest } from "../../src/games/chinese-checkers/manifest";
import { connect4Manifest } from "../../src/games/connect4/manifest";
import { gomokuManifest } from "../../src/games/gomoku/manifest";
import { jungleManifest } from "../../src/games/jungle/manifest";
import { reversiManifest } from "../../src/games/reversi/manifest";
import { xiangqiManifest } from "../../src/games/xiangqi/manifest";
import { CURRENT_BOARD_CAPABILITIES } from "../../src/games/plugin-meta";

function validManifest(): PluginManifest {
  return {
    id: "xiangqi",
    name: "中國象棋",
    version: "0.6.0",
    category: "board",
    runtime: "turn-based",
    capabilities: ["undo", "offline"],
    description: "河界分兩岸。",
    latinName: "Xiangqi",
    accent: "accent",
  };
}

describe("Plugin manifest validation", () => {
  it("names the four runtimes and implements turn-based, hidden-info, and puzzle", () => {
    expect(RUNTIME_KINDS).toEqual(["turn-based", "hidden-info", "puzzle", "realtime"]);
    expect(IMPLEMENTED_RUNTIME_KINDS).toEqual(["turn-based", "hidden-info", "puzzle"]);
    expect(PLUGIN_CAPABILITIES).toContain("hints");
  });

  it("accepts a minimal manifest and the reserved puzzle and realtime names", () => {
    expect(() => validateManifest(validManifest())).not.toThrow();
    expect(() => validateManifest({ ...validManifest(), runtime: "puzzle" })).not.toThrow();
    expect(() => validateManifest({ ...validManifest(), runtime: "realtime" })).not.toThrow();
  });

  it.each([
    ["non-object", null],
    ["empty name", { ...validManifest(), name: "  " }],
    ["bad version", { ...validManifest(), version: "0.6" }],
    ["unknown runtime", { ...validManifest(), runtime: "arcade" }],
    ["unknown capability", { ...validManifest(), capabilities: ["teleport"] }],
    ["duplicate capability", { ...validManifest(), capabilities: ["undo", "undo"] }],
    ["capabilities not an array", { ...validManifest(), capabilities: "undo" }],
    ["bad accent", { ...validManifest(), accent: "crimson" }],
    ["blank description", { ...validManifest(), description: "" }],
  ])("rejects %s", (_label, input) => {
    expect(() => validateManifest(input)).toThrow(PluginManifestError);
  });

  it("describes the current games without claiming hints", () => {
    expect(xiangqiManifest.runtime).toBe("turn-based");
    expect(gomokuManifest.runtime).toBe("turn-based");
    expect(banqiManifest.runtime).toBe("hidden-info");
    expect(reversiManifest.runtime).toBe("turn-based");
    expect(connect4Manifest.runtime).toBe("turn-based");
    expect(chineseCheckersManifest.runtime).toBe("turn-based");
    expect(jungleManifest.runtime).toBe("turn-based");
    expect(reversiManifest.name).toBe("黑白棋");
    expect(reversiManifest.boardSize).toBe("8 × 8");
    expect(connect4Manifest.name).toBe("四子棋");
    expect(chineseCheckersManifest.name).toBe("跳棋");
    expect(jungleManifest.name).toBe("鬥獸棋");
    for (const manifest of [
      xiangqiManifest,
      gomokuManifest,
      banqiManifest,
      reversiManifest,
      connect4Manifest,
      chineseCheckersManifest,
      jungleManifest,
    ]) {
      expect(() => validateManifest(manifest)).not.toThrow();
      expect(manifest.version).toBe("0.6.0");
      expect(manifest.category).toBe("board");
      expect(manifest.capabilities).toEqual(CURRENT_BOARD_CAPABILITIES);
      expect(manifest.capabilities).not.toContain("hints");
    }
  });
});
