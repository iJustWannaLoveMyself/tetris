import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createGame } from "../test/gameFactory";
import { renderWithGame } from "../test/renderWithGame";
import { ScoreBoard } from "./ScoreBoard";

describe("ScoreBoard", () => {
  it("показывает счёт и рекорд", () => {
    renderWithGame(<ScoreBoard />, {
      game: createGame({ score: 300, highScore: 800 }),
    });

    expect(screen.getByText(/СЧЁТ/)).toHaveTextContent("СЧЁТ: 300");
    expect(screen.getByText(/РЕКОРД/)).toHaveTextContent("РЕКОРД: 800");
  });

  it("в новой игре счёт и рекорд равны нулю", () => {
    renderWithGame(<ScoreBoard />);

    expect(screen.getByText(/СЧЁТ/)).toHaveTextContent("СЧЁТ: 0");
    expect(screen.getByText(/РЕКОРД/)).toHaveTextContent("РЕКОРД: 0");
  });
});
