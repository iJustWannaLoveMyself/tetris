import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { GameContext } from "../game/GameContext";
import type { UseTetrisResult } from "../hooks/useTetris";
import { createGame } from "./gameFactory";

export function renderWithGame(
  ui: ReactElement,
  value: Partial<UseTetrisResult> = {},
) {
  return render(
    <GameContext
      value={{
        game: createGame(),
        gameOverElapsed: null,
        isGameOverFinished: false,
        ...value,
      }}
    >
      {ui}
    </GameContext>,
  );
}
