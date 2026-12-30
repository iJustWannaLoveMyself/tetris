import { expect, test } from "@playwright/test";
import {
  catalogBody,
  deferred,
  mockPartner,
  nextFrames,
  seedRandom,
  startFromSave,
  SavedGame,
} from "./support";

const SAVED_WITH_SCORE: SavedGame = {
  playfield: Array.from({ length: 20 }, () => Array<0>(10).fill(0)),
  tetromino: {
    name: "O",
    matrix: [
      [1, 1],
      [1, 1],
    ],
    row: -2,
    column: 4,
  },
  nextQueue: ["I", "T", "S"],
  isGameOver: false,
  score: 300,
};

const queryOf = (url: URL) => url.searchParams.get("name") ?? "";

test("палитра: загрузка, затем данные партнёра", async ({ page }) => {
  const gate = deferred();
  await mockPartner(page, async (url) => {
    await gate.promise;
    return { body: catalogBody(queryOf(url)) };
  });

  await page.goto("./palettes");

  await expect(page.getByText("Загружаем палитру…")).toBeVisible();
  gate.resolve();
  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();
  await expect(page.getByText("Загружаем палитру…")).toHaveCount(0);
});

test("ошибка сервера и повторная попытка без перезагрузки страницы", async ({
  page,
}) => {
  let serverIsDown = true;
  await mockPartner(page, (url) =>
    serverIsDown
      ? { status: 500, body: { message: "boom" } }
      : { body: catalogBody(queryOf(url)) },
  );

  await page.goto("./palettes");

  await expect(page.getByRole("alert")).toContainText(
    "Не удалось загрузить палитру",
  );

  serverIsDown = false;
  await page.getByRole("button", { name: "Повторить" }).click();

  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("поиск, по которому ничего нет, показывает «Ничего не найдено»", async ({
  page,
}) => {
  await mockPartner(page, (url) => ({
    body: queryOf(url) === "zzzz" ? { colors: [] } : catalogBody(queryOf(url)),
  }));
  await page.goto("./palettes");
  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();

  await page.getByLabel("Поиск цвета").fill("zzzz");

  await expect(page.getByText("Ничего не найдено")).toBeVisible();
  await expect(page.getByRole("button", { name: "Применить" })).toBeDisabled();
});

test("баг-репорт: при быстрой смене запроса остаются данные последнего выбора", async ({
  page,
}) => {
  const darkRequested = deferred();
  const darkGate = deferred();
  const { served } = await mockPartner(page, async (url) => {
    const query = queryOf(url);
    if (query === "dark") {
      darkRequested.resolve();
      await darkGate.promise;
    }
    return { body: catalogBody(query) };
  });

  await page.goto("./palettes");
  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();

  const search = page.getByLabel("Поиск цвета");
  await search.fill("dark");
  await darkRequested.promise;
  await search.fill("light");
  await expect(page.getByText("light-1", { exact: true })).toBeVisible();

  darkGate.resolve();
  await expect
    .poll(() => served.filter((url) => queryOf(url) === "dark").length)
    .toBe(1);
  await nextFrames(page);

  await expect(page.getByText("light-1", { exact: true })).toBeVisible();
  await expect(page.getByText("dark-1", { exact: true })).toHaveCount(0);
});

test("выбранная палитра сохраняется между запусками", async ({ page }) => {
  await mockPartner(page);
  await page.goto("./palettes");

  await page.getByLabel("Поиск цвета").fill("dark");
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Применить" }).click();

  await page.reload();

  await expect
    .poll(() =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector("main")!)
          .getPropertyValue("--piece-I")
          .trim(),
      ),
    )
    .toBe("#0000ff");

  await expect(page.getByLabel("Поиск цвета")).toHaveValue("dark");
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();
});

test("палитры больше нет у партнёра: игра работает, прогресс и выбор не потеряны", async ({
  page,
}) => {
  await seedRandom(page);
  await startFromSave(page, SAVED_WITH_SCORE);
  await page.addInitScript(() => {
    localStorage.setItem(
      "tetris-settings",
      JSON.stringify({
        theme: "aurora",
        skin: { query: "dark" },
        playerName: "",
      }),
    );
  });
  await mockPartner(page, () => ({ status: 404, body: {} }));

  await page.goto("./");

  await expect(page.getByRole("alert")).toContainText(
    "Выбранная палитра недоступна",
  );
  await expect(page.getByRole("img", { name: "Игровое поле" })).toBeVisible();
  await expect(page.getByText(/СЧЁТ:\s*300/)).toBeVisible();

  const settings = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("tetris-settings") ?? "{}"),
  );
  expect(settings.skin).toEqual({ query: "dark" });
});

test("офлайн: сообщение и «Повторить», после возврата сети палитра грузится", async ({
  page,
  context,
}) => {
  await mockPartner(page);
  await page.goto("./palettes");
  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();

  await context.setOffline(true);
  await page.getByLabel("Поиск цвета").fill("dark");

  await expect(page.getByRole("alert")).toContainText("Нет подключения");
  await expect(page.getByText("Загружаем палитру…")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Повторить" })).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();
});
