import { useEffect, useState } from "react";
import { readMuted, readVolume, unlockAudio, writeMuted, writeVolume } from "./sound-manager";

export function SoundControls() {
  const [muted, setMuted] = useState(() => readMuted());
  const [volume, setVolume] = useState(() => Math.round(readVolume() * 100));

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  return (
    <div className="sound-controls">
      <button
        type="button"
        className="sound-mute"
        data-testid="sound-mute"
        aria-pressed={muted}
        aria-label={muted ? "打開聲音 Unmute" : "關閉聲音 Mute"}
        onClick={() => {
          unlockAudio();
          const next = !muted;
          writeMuted(next);
          setMuted(next);
        }}
      >
        {muted ? "聲音關" : "聲音開"}
      </button>
      <label className="sound-volume">
        <span>音量</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          data-testid="sound-volume"
          aria-label="音量 Volume"
          onChange={(event) => {
            unlockAudio();
            const next = Number(event.target.value);
            writeVolume(next / 100);
            setVolume(next);
          }}
        />
      </label>
    </div>
  );
}
