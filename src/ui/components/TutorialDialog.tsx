import type { GameId } from "../../core/game/types";
import { tutorialFor } from "../../content/tutorials";
import { useI18n } from "../../i18n";

export function TutorialDialog({ gameId, onClose }: { readonly gameId: GameId; readonly onClose: () => void }) {
  const { locale, t } = useI18n();
  const tutorial = tutorialFor(gameId, locale);
  return (
    <div className="tutorial-backdrop" role="presentation" onClick={onClose}>
      <section
        className="tutorial-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        data-testid="tutorial-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="tutorial-title">{t("tutorial.title")} · {tutorial.title}</h2>
        <ol>
          {tutorial.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <button type="button" data-testid="tutorial-close" onClick={onClose}>
          {t("tutorial.close")}
        </button>
      </section>
    </div>
  );
}
