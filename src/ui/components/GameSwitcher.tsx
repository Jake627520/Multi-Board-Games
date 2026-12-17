import type { GameId } from "../../core/game/types";
import type { GameListing } from "../../core/plugin/manifest";
import { useI18n } from "../../i18n";

interface GameSwitcherProps {
  readonly currentGameId: GameId;
  readonly availableGames: readonly GameListing[];
  readonly onSelectGame: (id: GameId) => void;
}

export function GameSwitcher({
  currentGameId,
  availableGames,
  onSelectGame,
}: GameSwitcherProps) {
  const { t, locale } = useI18n();
  return (
    <div className="game-switcher">
      <label htmlFor="game-select" className="visually-hidden">
        {t("switcher.label")}
      </label>
      <select
        id="game-select"
        data-testid="game-switcher-select"
        value={currentGameId}
        onChange={(e) => onSelectGame(e.target.value as GameId)}
        aria-label={t("switcher.aria")}
      >
        {availableGames.map((game) => (
          <option key={game.id} value={game.id}>
            {locale === "en" ? (game.latinName ?? game.name) : game.name}
          </option>
        ))}
      </select>
    </div>
  );
}
