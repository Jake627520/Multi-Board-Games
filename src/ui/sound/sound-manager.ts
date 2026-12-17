/**
 * Short retro cues synthesized with the Web Audio API. No audio files.
 * Missing or suspended audio (jsdom, locked autoplay) is a no-op.
 */

export type SoundCue =
  | "move"
  | "rotate"
  | "drop"
  | "clear"
  | "eat"
  | "bounce"
  | "break"
  | "win"
  | "over"
  | "click"
  | "place"
  | "flip";

const MUTE_KEY = "mbg.sound.muted";
const VOLUME_KEY = "mbg.sound.volume";
const DEFAULT_VOLUME = 0.4;

interface Tone {
  readonly freq: number;
  readonly dur: number;
  readonly type?: OscillatorType;
  readonly delay?: number;
  readonly gain?: number;
}

const CUES: Record<SoundCue, readonly Tone[]> = {
  move: [{ freq: 180, dur: 0.04, type: "square", gain: 0.18 }],
  rotate: [{ freq: 340, dur: 0.05, type: "square", gain: 0.2 }],
  drop: [{ freq: 120, dur: 0.08, type: "sawtooth", gain: 0.18 }],
  clear: [
    { freq: 523, dur: 0.07, type: "square", gain: 0.18 },
    { freq: 659, dur: 0.07, type: "square", delay: 0.06, gain: 0.18 },
    { freq: 784, dur: 0.1, type: "square", delay: 0.12, gain: 0.18 },
  ],
  eat: [{ freq: 680, dur: 0.06, type: "square", gain: 0.2 }],
  bounce: [{ freq: 420, dur: 0.03, type: "square", gain: 0.16 }],
  break: [{ freq: 200, dur: 0.06, type: "square", gain: 0.2 }],
  win: [
    { freq: 523, dur: 0.09, type: "square", gain: 0.18 },
    { freq: 659, dur: 0.09, type: "square", delay: 0.09, gain: 0.18 },
    { freq: 784, dur: 0.16, type: "square", delay: 0.18, gain: 0.18 },
  ],
  over: [
    { freq: 220, dur: 0.1, type: "sawtooth", gain: 0.16 },
    { freq: 160, dur: 0.12, type: "sawtooth", delay: 0.09, gain: 0.16 },
    { freq: 110, dur: 0.16, type: "sawtooth", delay: 0.18, gain: 0.16 },
  ],
  click: [{ freq: 880, dur: 0.02, type: "square", gain: 0.1 }],
  place: [{ freq: 240, dur: 0.04, type: "triangle", gain: 0.14 }],
  flip: [{ freq: 520, dur: 0.04, type: "square", gain: 0.14 }],
};

type AudioCtor = new () => AudioContext;

let context: AudioContext | null = null;

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function audioCtor(): AudioCtor | null {
  const host = globalThis as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return host.AudioContext ?? host.webkitAudioContext ?? null;
}

export function readMuted(): boolean {
  try {
    return storage()?.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeMuted(muted: boolean): void {
  try {
    storage()?.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // Private mode and quota failures stay silent.
  }
}

export function readVolume(): number {
  try {
    const raw = storage()?.getItem(VOLUME_KEY);
    if (raw == null || raw === "") return DEFAULT_VOLUME;
    const value = Number(raw);
    if (!Number.isFinite(value)) return DEFAULT_VOLUME;
    return Math.min(1, Math.max(0, value));
  } catch {
    return DEFAULT_VOLUME;
  }
}

export function writeVolume(volume: number): void {
  const clamped = Math.min(1, Math.max(0, volume));
  try {
    storage()?.setItem(VOLUME_KEY, String(clamped));
  } catch {
    // Ignore storage failures; playback still uses the in-memory call value.
  }
}

/** Drop a cached context. Tests use this after stubbing AudioContext. */
export function resetSoundManager(): void {
  try {
    void context?.close();
  } catch {
    // Already closed or unavailable.
  }
  context = null;
}

export function unlockAudio(): void {
  const Ctor = audioCtor();
  if (!Ctor) return;
  try {
    if (!context) context = new Ctor();
    if (context.state === "suspended") void context.resume().catch(() => undefined);
  } catch {
    context = null;
  }
}

export function playSound(cue: SoundCue): void {
  try {
    if (readMuted() || readVolume() <= 0) return;
    const Ctor = audioCtor();
    if (!Ctor) return;
    if (!context) context = new Ctor();
    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
      return;
    }
    const now = typeof context.currentTime === "number" ? context.currentTime : 0;
    const volume = readVolume();
    for (const tone of CUES[cue]) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = tone.type ?? "square";
      osc.frequency.value = tone.freq;
      gain.gain.value = (tone.gain ?? 0.18) * volume;
      osc.connect(gain);
      gain.connect(context.destination);
      const start = now + (tone.delay ?? 0);
      osc.start(start);
      osc.stop(start + tone.dur);
    }
  } catch {
    // Headless browsers and blocked autoplay must not break the game.
  }
}
