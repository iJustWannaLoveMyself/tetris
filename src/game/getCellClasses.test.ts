import { describe, expect, it } from "vitest";
import { createGame } from "../test/gameFactory";
import {
  countFilledCells,
  getCellClasses,
  getGameOverDuration,
} from "./getCellClasses";
import { convertPositionToIndex as at } from "./utilities";

const nonEmpty = (classes: string[]) => classes.filter(Boolean);

describe("getCellClasses", () => {
  it("рисует фигуру и её тень на дне поля", () => {
    const classes = getCellClasses(
      createGame({ piece: "O", row: 0, column: 4 }),
    );

    for (const [row, column] of [
      [0, 4],
      [0, 5],
      [1, 4],
      [1, 5],
    ]) {
      expect(classes[at(row, column)]).toBe("O");
    }
    for (const [row, column] of [
      [18, 4],
      [18, 5],
      [19, 4],
      [19, 5],
    ]) {
      expect(classes[at(row, column)]).toBe("ghost");
    }
    expect(nonEmpty(classes)).toHaveLength(8);
    expect(classes[at(2, 4)]).toBe("");
  });

  it("зафиксированные клетки получают имя своей фигуры", () => {
    const classes = getCellClasses(
      createGame({
        cells: [
          [19, 0, "J"],
          [19, 1, "Z"],
        ],
      }),
    );

    expect(classes[at(19, 0)]).toBe("J");
    expect(classes[at(19, 1)]).toBe("Z");
  });

  it("клетка под тенью и фигурой одновременно получает оба класса", () => {
    const classes = getCellClasses(
      createGame({ piece: "O", row: 18, column: 4 }),
    );

    expect(classes[at(18, 4)]).toBe("O ghost");
    expect(classes[at(19, 5)]).toBe("O ghost");
  });

  it("часть фигуры выше поля не рисуется", () => {
    const classes = getCellClasses(
      createGame({ piece: "O", row: -1, column: 4 }),
    );

    expect(classes[at(0, 4)]).toBe("O");
    expect(classes[at(0, 5)]).toBe("O");
    expect(classes.filter((value) => value === "O")).toHaveLength(2);
  });

  it("размер поля — 20 строк по 10 клеток", () => {
    expect(getCellClasses(createGame())).toHaveLength(200);
  });
});

describe("анимация конца игры", () => {
  const game = createGame({
    piece: "O",
    row: -2,
    column: 4,
    cells: [[19, 0, "J"]],
  });
  const ghost = [at(18, 4), at(18, 5), at(19, 4), at(19, 5)];
  const placed = at(19, 0);

  it("длительность зависит от числа заполненных клеток", () => {
    expect(countFilledCells(game)).toBe(5);
    expect(getGameOverDuration(5)).toBe(1050);
  });

  it("в начале клетки исчезают по очереди, начиная с первой", () => {
    const classes = getCellClasses(game, 0);

    expect(classes[at(18, 4)]).toBe("ghost hide");
    expect(classes[at(18, 5)]).toBe("ghost");
    expect(classes[placed]).toBe("J");
  });

  it("первая клетка скрывается полностью, следующие ещё исчезают", () => {
    const classes = getCellClasses(game, 505);

    expect(classes[at(18, 4)]).toBe("");
    expect(classes[at(18, 5)]).toBe("ghost hide");
    expect(classes[placed]).toBe("J hide");
  });

  it("грустное лицо не появляется раньше конца анимации", () => {
    const classes = getCellClasses(game, getGameOverDuration(5) - 1);

    expect(classes.filter((value) => value === "sad")).toHaveLength(0);
  });

  it("в конце на поле остаётся только грустное лицо", () => {
    const classes = getCellClasses(game, getGameOverDuration(5));

    expect(classes.filter((value) => value === "sad")).toHaveLength(24);
    expect(nonEmpty(classes).every((value) => value === "sad")).toBe(true);
    expect(classes[at(5, 2)]).toBe("sad");
    expect(classes[at(5, 7)]).toBe("sad");
    expect(classes[at(15, 1)]).toBe("sad");
    expect(classes[at(15, 8)]).toBe("sad");
    for (const index of ghost) expect(classes[index]).toBe("");
  });
});
