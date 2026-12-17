import { useEffect, useState } from "react";
import { readMuted, readVolume, unlockAudio, writeMuted, writeVolume } from "./sound-manager";
import { useI18n } from "../../i18n";

export function SoundControls() {
  const { t } = useI18n();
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
        aria-label={muted ? t("sound.unmute") : t("sound.mute")}
        onClick={() => {
          unlockAudio();
          const next = !muted;
          writeMuted(next);
          setMuted(next);
        }}
      >
        {muted ? t("sound.off") : t("sound.on")}
      </button>
      <label className="sound-volume">
        <span>{t("sound.volume")}</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          data-testid="sound-volume"
          aria-label={t("sound.slider")}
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
