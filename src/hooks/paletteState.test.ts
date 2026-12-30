import { describe, expect, it } from "vitest";
import { getPaletteState } from "./paletteState";

type Query = Parameters<typeof getPaletteState>[0];

const query = (over: Partial<Query> = {}): Query => ({
  data: undefined,
  error: null,
  isError: false,
  isFetching: false,
  fetchStatus: "idle",
  ...over,
});

describe("getPaletteState", () => {
  it("запрос на паузе и данных нет — offline, а не loading", () => {
    expect(getPaletteState(query({ fetchStatus: "paused" }))).toEqual({
      kind: "offline",
    });
  });

  it("пауза после ошибки — тоже offline", () => {
    const state = getPaletteState(
      query({ fetchStatus: "paused", isError: true, error: new Error("x") }),
    );
    expect(state.kind).toBe("offline");
  });

  it("пауза, но данные уже есть — ready", () => {
    const palette = { colors: [] };
    expect(
      getPaletteState(query({ fetchStatus: "paused", data: palette })),
    ).toEqual({ kind: "ready", palette });
  });

  it("реальная загрузка — loading", () => {
    expect(
      getPaletteState(query({ fetchStatus: "fetching", isFetching: true })),
    ).toEqual({ kind: "loading" });
  });
});
