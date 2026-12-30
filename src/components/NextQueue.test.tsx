import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createGame } from "../test/gameFactory";
import { renderWithGame } from "../test/renderWithGame";
import { NextQueue } from "./NextQueue";

describe("NextQueue", () => {
  it("показывает следующие фигуры в порядке очереди", () => {
    renderWithGame(<NextQueue />, {
      game: createGame({ queue: ["T", "I", "O"] }),
    });

    const items = within(
      screen.getByRole("list", { name: "Следующие фигуры" }),
    ).getAllByRole("listitem");

    expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
      "Фигура T",
      "Фигура I",
      "Фигура O",
    ]);
  });

  it("рисует каждую фигуру по четырём клеткам её цвета", () => {
    renderWithGame(<NextQueue />, {
      game: createGame({ queue: ["T", "I", "O"] }),
    });

    for (const name of ["T", "I", "O"]) {
      const item = screen.getByRole("listitem", { name: `Фигура ${name}` });
      expect(item.querySelectorAll(`.mini-cell.${name}`)).toHaveLength(4);
    }
  });
});
