import { screen } from "@testing-library/react";
import type { GameId } from "../../src/core/game/types";

export function waitForBoard(id: GameId): Promise<HTMLElement> {
  return screen.findByTestId(`${id}-board`);
}
