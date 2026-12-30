import { describe, expect, it, vi } from "vitest";
import { catalogBody, jsonResponse } from "../test/fetchMock";
import {
  EmptyPaletteError,
  UnexpectedFormatError,
  isValidQuery,
  loadPalette,
  normalizeQuery,
  parsePalette,
} from "./palettes";
import { paletteToCssVars } from "../settings/paletteVars";

const signal = new AbortController().signal;

describe("parsePalette", () => {
  it("из семи найденных цветов берёт все по порядку", () => {
    const palette = parsePalette(catalogBody("a", 7));

    expect(palette.colors.map((color) => color.name)).toEqual([
      "a-1",
      "a-2",
      "a-3",
      "a-4",
      "a-5",
      "a-6",
      "a-7",
    ]);
    expect(palette.colors[0]).toEqual({ hex: "#0000ff", name: "a-1" });
  });

  it("из длинного списка берёт семь цветов равномерно, а не первые подряд", () => {
    const palette = parsePalette(catalogBody("a", 14));

    expect(palette.colors.map((color) => color.name)).toEqual([
      "a-1",
      "a-3",
      "a-5",
      "a-7",
      "a-9",
      "a-11",
      "a-13",
    ]);
  });

  it.each<[string, unknown]>([
    ["пустой список", { colors: [] }],
    ["меньше семи цветов", catalogBody("a", 3)],
  ])("%s — «ничего не найдено»", (_name, data) => {
    expect(() => parsePalette(data)).toThrow(EmptyPaletteError);
  });

  it.each<[string, unknown]>([
    ["не объект", null],
    ["нет colors", {}],
    ["colors не массив", { colors: "red" }],
    ["цвет не объект", { colors: [1] }],
    ["цвет без hex", { colors: [{ name: "x" }] }],
    [
      "некорректный hex",
      { colors: [{ hex: "red; background: url(x)", name: "x" }] },
    ],
    ["цвет без названия", { colors: [{ hex: "#112233" }] }],
  ])("неожиданный формат (%s) → UnexpectedFormatError", (_name, data) => {
    expect(() => parsePalette(data)).toThrow(UnexpectedFormatError);
  });
});

describe("запрос поиска", () => {
  it("нормализуется: пробелы и регистр", () => {
    expect(normalizeQuery("  Dark   BLUE ")).toBe("dark blue");
  });

  it("слишком короткий и слишком длинный запрос недопустимы", () => {
    expect(isValidQuery("b")).toBe(false);
    expect(isValidQuery("bl")).toBe(true);
    expect(isValidQuery("x".repeat(31))).toBe(false);
    expect(isValidQuery(" blue")).toBe(false);
  });
});

describe("loadPalette", () => {
  it("ищет цвета у партнёра по адресу из окружения и передаёт signal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(catalogBody("t")));
    vi.stubGlobal("fetch", fetchMock);

    await loadPalette("dark blue", signal);

    const [url, init] = fetchMock.mock.calls[0];
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://partner.test");
    expect(parsed.pathname).toBe("/v1/names/");
    expect(parsed.searchParams.get("name")).toBe("dark blue");
    expect(init).toEqual({ signal });
  });

  it("ответ 500 — ошибка с кодом", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 500 })),
    );

    await expect(loadPalette("blue", signal)).rejects.toThrow("HTTP 500");
  });

  it.each([400, 404, 410])("ответ %i — «ничего не найдено»", async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status })),
    );
    await expect(loadPalette("blue", signal)).rejects.toBeInstanceOf(
      EmptyPaletteError,
    );
  });

  it("пустой список в ответе — «ничего не найдено»", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ colors: [] })),
    );

    await expect(loadPalette("zzzz", signal)).rejects.toBeInstanceOf(
      EmptyPaletteError,
    );
  });

  it("ответ не JSON — неожиданный формат", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>")));

    await expect(loadPalette("blue", signal)).rejects.toBeInstanceOf(
      UnexpectedFormatError,
    );
  });

  it("без VITE_API_URL понятная ошибка, а не запрос на случайный адрес", async () => {
    vi.stubEnv("VITE_API_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(loadPalette("blue", signal)).rejects.toThrow("VITE_API_URL");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("paletteToCssVars", () => {
  it("раскладывает цвета по фигурам в порядке I, J, L, O, S, Z, T", () => {
    const vars = paletteToCssVars(parsePalette(catalogBody("a")));

    expect(vars).toMatchObject({
      "--piece-I": "#0000ff",
      "--piece-J": "#0101ff",
      "--piece-L": "#0202ff",
      "--piece-O": "#0303ff",
      "--piece-S": "#0404ff",
      "--piece-Z": "#0505ff",
      "--piece-T": "#0606ff",
    });
  });
});
