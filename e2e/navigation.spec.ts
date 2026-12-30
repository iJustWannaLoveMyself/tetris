import { expect, test } from "@playwright/test";
import { mockPartner, seedRandom } from "./support";

test.beforeEach(async ({ page }) => {
  await mockPartner(page);
  await seedRandom(page);
});

test("«Назад» из палитры возвращает к поиску с прежним запросом, «Вперёд» — в палитру", async ({
  page,
}) => {
  await page.goto("./palettes");
  const search = page.getByLabel("Поиск цвета");
  await search.clear();
  await search.pressSequentially("dark");

  await expect(page).toHaveURL(/\/palettes\?q=dark$/);
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Открыть палитру" }).click();
  await expect(page).toHaveURL(/\/palettes\/dark$/);
  const heading = page.getByRole("heading", {
    level: 1,
    name: "Палитра «dark»",
  });
  await expect(heading).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL(/\/palettes\?q=dark$/);
  await expect(page.getByLabel("Поиск цвета")).toHaveValue("dark");
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();

  await page.goForward();

  await expect(page).toHaveURL(/\/palettes\/dark$/);
  await expect(heading).toBeVisible();
});

test("прямая ссылка на палитру в чистой сессии и обновление страницы", async ({
  page,
}) => {
  await page.goto("./palettes/dark");

  const heading = page.getByRole("heading", {
    level: 1,
    name: "Палитра «dark»",
  });
  await expect(heading).toBeVisible();
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL(/\/palettes\/dark$/);
  await expect(heading).toBeVisible();
  await expect(page.getByText("dark-1", { exact: true })).toBeVisible();
});

test("ссылка на результаты поиска открывается с выбранным запросом", async ({
  page,
}) => {
  await page.goto("./palettes?q=light");

  await expect(page.getByLabel("Поиск цвета")).toHaveValue("light");
  await expect(page.getByText("light-1", { exact: true })).toBeVisible();
});

test("адрес без запроса дополняется запросом по умолчанию", async ({
  page,
}) => {
  await page.goto("./palettes");
  await expect(page).toHaveURL(/\/palettes\?q=blue$/);
  await expect(page.getByLabel("Поиск цвета")).toHaveValue("blue");
  await expect(page.getByText("blue-1", { exact: true })).toBeVisible();
});

test("неизвестный адрес: сообщение и переход в игру", async ({ page }) => {
  await page.goto("./no-such-page");

  await expect(
    page.getByRole("heading", { level: 1, name: "Такой страницы нет" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Перейти к игре" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("img", { name: "Игровое поле" })).toBeVisible();
});

test("адрес палитры в другом регистре приводится к каноническому", async ({
  page,
}) => {
  await page.goto("./palettes/Dark");
  await expect(page).toHaveURL(/\/palettes\/dark$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Палитра «dark»" }),
  ).toBeVisible();
});

test("старая ссылка на палитру, которой больше нет: сообщение и переход к поиску", async ({
  page,
}) => {
  await mockPartner(page, () => ({ status: 404, body: {} }));

  await page.goto("./palettes/dark");

  await expect(
    page.getByRole("heading", { level: 1, name: "Такой палитры нет" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "К поиску палитр" }).click();
  await expect(page).toHaveURL(/\/palettes(\?.*)?$/);
});

test("Ctrl+клик по ссылке открывает палитру в новой вкладке, исходная остаётся", async ({
  page,
}) => {
  await page.goto("./palettes?q=dark");
  const link = page.getByRole("link", { name: "Открыть палитру" });
  await expect(link).toBeVisible();

  const [popup] = await Promise.all([
    page.context().waitForEvent("page"),
    link.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await popup.waitForLoadState();

  await expect(popup).toHaveURL(/\/palettes\/dark$/);
  await expect(
    popup.getByRole("heading", { level: 1, name: "Палитра «dark»" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/palettes\?q=dark$/);
});
