import type { Page } from "@playwright/test";

export function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

export function catalogBody(prefix: string, count = 7) {
  const hexByte = (i: number) => i.toString(16).padStart(2, "0");
  return {
    colors: Array.from({ length: count }, (_, i) => ({
      name: `${prefix}-${i + 1}`,
      hex: `#${hexByte(i)}${hexByte(i)}ff`,
    })),
  };
}

export interface PartnerReply {
  status?: number;
  body?: unknown;
}

export type PartnerHandler = (url: URL) => PartnerReply | Promise<PartnerReply>;

export async function mockPartner(page: Page, handler?: PartnerHandler) {
  const served: URL[] = [];
  const isSearch = (url: URL) => url.pathname.endsWith("/v1/names/");
  await page.context().route(isSearch, async (route) => {
    const url = new URL(route.request().url());
    const reply = handler
      ? await handler(url)
      : { body: catalogBody(url.searchParams.get("name") ?? "unknown") };
    try {
      await route.fulfill({
        status: reply.status ?? 200,
        contentType: "application/json",
        body: JSON.stringify(reply.body ?? {}),
      });
    } catch {
      //
    } finally {
      served.push(url);
    }
  });
  return { served };
}

export async function nextFrames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

export async function seedRandom(page: Page, seed = 1) {
  await page.addInitScript((initial) => {
    let state = initial;
    Math.random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }, seed);
}

export type FieldCell = 0 | "I" | "J" | "L" | "O" | "S" | "Z" | "T";

export interface SavedGame {
  playfield: FieldCell[][];
  tetromino: { name: string; matrix: number[][]; row: number; column: number };
  nextQueue: string[];
  isGameOver: false;
  score: number;
}

export async function startFromSave(page: Page, save: SavedGame) {
  await page.addInitScript((data) => {
    if (sessionStorage.getItem("e2e-seeded")) return;
    sessionStorage.setItem("e2e-seeded", "1");
    localStorage.setItem("tetris-save", JSON.stringify(data));
  }, save);
}

export function boardCell(page: Page, row: number, column: number) {
  return page
    .getByRole("img", { name: "Игровое поле" })
    .locator(`[data-row="${row}"][data-col="${column}"]`);
}

export const hasState = (state: string) => new RegExp(`(^|\\s)${state}(\\s|$)`);
