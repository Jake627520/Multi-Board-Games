import type { ReplaySpeed } from "../hooks/useGameSession";
import { useI18n } from "../../i18n";

export interface ReplayControlsProps {
  readonly currentStep: number;
  readonly totalSteps: number;
  readonly isPlaying: boolean;
  readonly speed: ReplaySpeed;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onStepTo: (step: number) => void;
  readonly onTogglePlay: () => void;
  readonly onSpeedChange: (speed: ReplaySpeed) => void;
  readonly onExit: () => void;
}

const SPEED_VALUES: { value: ReplaySpeed; label: "replay.slow" | "replay.normal" | "replay.fast" }[] = [
  { value: 1200, label: "replay.slow" },
  { value: 800, label: "replay.normal" },
  { value: 400, label: "replay.fast" },
];

export function ReplayControls({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  onPrev,
  onNext,
  onStepTo,
  onTogglePlay,
  onSpeedChange,
  onExit,
}: ReplayControlsProps) {
  const { t } = useI18n();
  return (
    <div className="replay-controls" data-testid="replay-controls">
      <div className="replay-toolbar">
        <button
          type="button"
          onClick={() => onStepTo(0)}
          title={t("replay.first")}
          data-testid="replay-first"
        >
          ⏮
        </button>
        <button
          type="button"
          onClick={onPrev}
          disabled={currentStep <= 0}
          title={t("replay.prev")}
          data-testid="replay-prev"
        >
          ◀
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          title={isPlaying ? t("replay.pause") : t("replay.play")}
          data-testid="replay-play-toggle"
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={currentStep >= totalSteps}
          title={t("replay.next")}
          data-testid="replay-next"
        >
          ▶
        </button>
        <button
          type="button"
          onClick={() => onStepTo(totalSteps)}
          title={t("replay.last")}
          data-testid="replay-last"
        >
          ⏭
        </button>

        <span className="replay-step-label" data-testid="replay-step-label">
          {t("replay.step", { current: currentStep, total: totalSteps })}
        </span>

        <div className="replay-speed">
          {SPEED_VALUES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={speed === s.value ? "active" : ""}
              onClick={() => onSpeedChange(s.value)}
              data-testid={`replay-speed-${s.value}`}
            >
              {t(s.label)}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="replay-exit"
          onClick={onExit}
          data-testid="replay-exit"
        >
          {t("replay.exit")}
        </button>
      </div>

      <input
        type="range"
        min={0}
        max={totalSteps}
        value={currentStep}
        onChange={(e) => onStepTo(Number(e.target.value))}
        className="replay-slider"
        aria-label={t("replay.progress")}
        data-testid="replay-slider"
      />
    </div>
  );
}
