import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { convertPositionToIndex as at } from "../game/utilities";
import { createGame } from "../test/gameFactory";
import { renderWithGame } from "../test/renderWithGame";
import { Board } from "./Board";
import { hasState } from "../test/cells";

const getCells = () =>
  Array.from(screen.getByRole("img", { name: "Игровое поле" }).children);

describe("Board", () => {
  it("рисует поле 10×20", () => {
    renderWithGame(<Board />);

    expect(getCells()).toHaveLength(200);
  });

  it("показывает фигуру, тень и зафиксированные клетки", () => {
    renderWithGame(<Board />, {
      game: createGame({
        piece: "O",
        row: 0,
        column: 4,
        cells: [[19, 0, "J"]],
      }),
    });
    const cells = getCells();

    expect(cells[at(0, 4)]).toHaveAttribute("data-cell", hasState("O"));
    expect(cells[at(1, 5)]).toHaveAttribute("data-cell", hasState("O"));
    expect(cells[at(19, 4)]).toHaveAttribute("data-cell", hasState("ghost"));
    expect(cells[at(19, 0)]).toHaveAttribute("data-cell", hasState("J"));
  });

  it("пустые клетки без классов", () => {
    renderWithGame(<Board />);

    expect(getCells()[at(10, 0)]).not.toHaveAttribute("data-cell");
  });

  it("в конце игры поле очищается и появляется грустное лицо", () => {
    renderWithGame(<Board />, {
      game: createGame({ isGameOver: true }),
      gameOverElapsed: 5000,
    });
    const cells = getCells();
    const states = cells.map((cell) => cell.getAttribute("data-cell") ?? "");

    expect(states.filter((s) => s.split(" ").includes("sad"))).toHaveLength(24);
    expect(states.filter((s) => s.split(" ").includes("ghost"))).toHaveLength(
      0,
    );
  });
});
