import { afterEach, describe, expect, it, vi } from "vitest";
import { playSound, readMuted, readVolume, resetSoundManager, unlockAudio, writeMuted, writeVolume } from "../../src/ui/sound/sound-manager";

describe("sound manager", () => {
  afterEach(() => {
    resetSoundManager();
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it("persists mute and volume", () => {
    expect(readMuted()).toBe(false);
    expect(readVolume()).toBeCloseTo(0.4);
    writeMuted(true);
    expect(readMuted()).toBe(true);
    expect(window.localStorage.getItem("mbg.sound.muted")).toBe("1");
    writeMuted(false);
    expect(readMuted()).toBe(false);
    writeVolume(0.25);
    expect(readVolume()).toBeCloseTo(0.25);
    writeVolume(4);
    expect(readVolume()).toBe(1);
    writeVolume(-2);
    expect(readVolume()).toBe(0);
  });

  it("does nothing when Web Audio is missing", () => {
    expect(() => unlockAudio()).not.toThrow();
    expect(() => playSound("move")).not.toThrow();
    expect(() => playSound("win")).not.toThrow();
  });

  it("skips synthesis while muted and plays after unmute", () => {
    const started: string[] = [];
    class FakeContext {
      state = "running";
      currentTime = 0;
      destination = {};
      resume() {
        this.state = "running";
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
      createGain() {
        return { gain: { value: 0 }, connect() {} };
      }
      createOscillator() {
        return {
          type: "square",
          frequency: { value: 0 },
          connect() {},
          start() {
            started.push("start");
          },
          stop() {},
        };
      }
    }
    vi.stubGlobal("AudioContext", FakeContext);
    writeMuted(true);
    unlockAudio();
    playSound("rotate");
    expect(started).toEqual([]);
    writeMuted(false);
    playSound("rotate");
    expect(started.length).toBe(1);
  });

  it("does not throw when the context is suspended", () => {
    class FakeContext {
      state = "suspended";
      currentTime = 0;
      destination = {};
      resume() {
        return Promise.reject(new Error("no gesture"));
      }
      close() {
        return Promise.resolve();
      }
      createGain() {
        return { gain: { value: 0 }, connect() {} };
      }
      createOscillator() {
        return {
          type: "square",
          frequency: { value: 0 },
          connect() {},
          start() {},
          stop() {},
        };
      }
    }
    vi.stubGlobal("AudioContext", FakeContext);
    expect(() => {
      unlockAudio();
      playSound("bounce");
    }).not.toThrow();
  });
});
