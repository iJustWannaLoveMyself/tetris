import { expect, test } from "@playwright/test";
import {
  boardCell,
  hasState,
  mockPartner,
  seedRandom,
  startFromSave,
} from "./support";
import type { FieldCell, SavedGame } from "./support";

const I_PIECE = {
  name: "I",
  matrix: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  row: -2,
  column: 3,
};

const O_PIECE = {
  name: "O",
  matrix: [
    [1, 1],
    [1, 1],
  ],
  row: -2,
  column: 4,
};

function emptyField(): FieldCell[][] {
  return Array.from({ length: 20 }, () => Array<FieldCell>(10).fill(0));
}

const ONE_LINE_TO_GO: SavedGame = (() => {
  const playfield = emptyField();
  for (let column = 4; column < 10; column++) playfield[19][column] = "J";
  return {
    playfield,
    tetromino: I_PIECE,
    nextQueue: ["O", "T", "S"],
    isGameOver: false,
    score: 0,
  };
})();

const NEW_GAME_WITH_O: SavedGame = {
  playfield: emptyField(),
  tetromino: O_PIECE,
  nextQueue: ["I", "T", "S"],
  isGameOver: false,
  score: 0,
};

const NEW_GAME_WITH_I: SavedGame = { ...NEW_GAME_WITH_O, tetromino: I_PIECE };

test.beforeEach(async ({ page }) => {
  await mockPartner(page);
  await seedRandom(page);
});

test("главный сценарий: игра доходит до конца и начинается заново", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.goto("./");
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));

  await expect(page.getByRole("img", { name: "Игровое поле" })).toBeVisible();
  await expect(page.getByText(/СЧЁТ:\s*0/)).toBeVisible();
  await expect(page.getByText(/РЕКОРД:\s*0/)).toBeVisible();
  await expect(page.getByText(/Игра окончена/)).toHaveCount(0);

  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  const gameOver = page.getByText(/Игра окончена/);
  for (let i = 0; i < 60; i++) {
    if (await gameOver.isVisible()) break;
    await page.keyboard.press("Space");
  }
  await expect(gameOver).toBeVisible();

  await page.clock.runFor(30_000);
  await expect(page.getByText(/Нажмите любую клавишу/)).toBeVisible();
  await page.keyboard.press("Enter");

  await expect(page.getByText(/Игра окончена/)).toHaveCount(0);
  await expect(page.getByText(/СЧЁТ:\s*0/)).toBeVisible();
});

test("стрелка влево сдвигает фигуру, тень следует за ней", async ({ page }) => {
  await startFromSave(page, NEW_GAME_WITH_O);
  await page.goto("./");

  await expect(boardCell(page, 19, 4)).toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
  await expect(boardCell(page, 19, 5)).toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );

  await page.keyboard.press("ArrowLeft");

  await expect(boardCell(page, 19, 3)).toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
  await expect(boardCell(page, 19, 4)).toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
  await expect(boardCell(page, 19, 5)).not.toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
});

test("стрелка вверх поворачивает фигуру", async ({ page }) => {
  await startFromSave(page, NEW_GAME_WITH_I);
  await page.goto("./");

  await expect(boardCell(page, 19, 3)).toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
  await expect(boardCell(page, 16, 5)).not.toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );

  await page.keyboard.press("ArrowUp");

  for (const row of [16, 17, 18, 19]) {
    await expect(boardCell(page, row, 5)).toHaveAttribute(
      "data-cell",
      hasState("ghost"),
    );
  }
  await expect(boardCell(page, 19, 3)).not.toHaveAttribute(
    "data-cell",
    hasState("ghost"),
  );
});

test("заполненная линия исчезает, счёт и рекорд растут", async ({ page }) => {
  await startFromSave(page, ONE_LINE_TO_GO);
  await page.goto("./");
  await expect(page.getByText(/СЧЁТ:\s*0/)).toBeVisible();
  await expect(boardCell(page, 19, 4)).toHaveAttribute(
    "data-cell",
    hasState("J"),
  );

  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Space");

  await expect(page.getByText(/СЧЁТ:\s*100/)).toBeVisible();
  await expect(page.getByText(/РЕКОРД:\s*100/)).toBeVisible();
  await expect(boardCell(page, 19, 4)).not.toHaveAttribute(
    "data-cell",
    hasState("J"),
  );
  await expect(boardCell(page, 19, 0)).not.toHaveAttribute(
    "data-cell",
    hasState("I"),
  );

  const queue = page
    .getByRole("list", { name: "Следующие фигуры" })
    .getByRole("listitem");
  await expect(queue.nth(0)).toHaveAccessibleName("Фигура T");
  await expect(queue.nth(1)).toHaveAccessibleName("Фигура S");
});

test("прогресс сохраняется после перезагрузки страницы", async ({ page }) => {
  await startFromSave(page, ONE_LINE_TO_GO);
  await page.goto("./");
  await expect(page.getByText(/СЧЁТ:\s*0/)).toBeVisible();
  await expect(boardCell(page, 19, 4)).toHaveAttribute(
    "data-cell",
    hasState("J"),
  );

  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Space");
  await expect(page.getByText(/СЧЁТ:\s*100/)).toBeVisible();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("tetris-save") ?? "{}").score === 100,
  );

  await page.reload();

  await expect(page.getByText(/СЧЁТ:\s*100/)).toBeVisible();
  await expect(page.getByText(/РЕКОРД:\s*100/)).toBeVisible();
  await expect(boardCell(page, 19, 4)).not.toHaveAttribute(
    "data-cell",
    hasState("J"),
  );
  await expect(
    page
      .getByRole("list", { name: "Следующие фигуры" })
      .getByRole("listitem")
      .first(),
  ).toHaveAccessibleName("Фигура T");
});

test("имя игрока сохраняется между запусками", async ({ page }) => {
  await page.goto("./");

  await page.getByLabel("ИГРОК").fill("Боря");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("tetris-settings")))
    .toContain("Аня");
  await page.reload();

  await expect(page.getByLabel("ИГРОК")).toHaveValue("Аня");
});

test("тема сохраняется между запусками", async ({ page }) => {
  await page.goto("./");

  await page.getByRole("checkbox", { name: "Ночная тема" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");

  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await expect(
    page.getByRole("checkbox", { name: "Ночная тема" }),
  ).toBeChecked();
});
