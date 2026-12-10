import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createGame } from "../test/gameFactory";
import { renderWithGame } from "../test/renderWithGame";
import { GameStatus } from "./GameStatus";

describe("GameStatus", () => {
  it("пока идёт игра, ничего не показывает", () => {
    renderWithGame(<GameStatus />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("в конце игры сообщает об этом, пока идёт анимация", () => {
    renderWithGame(<GameStatus />, {
      game: createGame({ isGameOver: true }),
      gameOverElapsed: 100,
    });

    expect(screen.getByRole("status")).toHaveTextContent("Игра окончена");
    expect(screen.queryByText(/Нажмите любую клавишу/)).not.toBeInTheDocument();
  });

  it("после анимации предлагает начать заново", () => {
    renderWithGame(<GameStatus />, {
      game: createGame({ isGameOver: true }),
      gameOverElapsed: 5000,
      isGameOverFinished: true,
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Игра окончена. Нажмите любую клавишу, чтобы начать заново",
    );
  });
});
