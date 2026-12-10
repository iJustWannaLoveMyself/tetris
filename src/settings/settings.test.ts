import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
  settingsReducer,
} from "./settings";

describe("настройки игрока", () => {
  it("без сохранения — значения по умолчанию", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("сохранённые настройки восстанавливаются", () => {
    const settings = {
      theme: "night" as const,
      skin: { query: "dark blue" },
      playerName: "Аня",
    };
    saveSettings(settings);

    expect(loadSettings()).toEqual(settings);
  });

  it("испорченный JSON — значения по умолчанию", () => {
    localStorage.setItem(SETTINGS_KEY, "{{{");

    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("некорректный запрос палитры отбрасывается, остальные настройки сохраняются", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "night", skin: { query: "b" } }),
    );

    expect(loadSettings()).toEqual({
      theme: "night",
      skin: null,
      playerName: "",
    });
  });

  it("сохранение прежнего формата (схема и цвет) не ломает загрузку", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        theme: "night",
        skin: { mode: "monochrome-dark", seed: "0047ab" },
      }),
    );

    expect(loadSettings()).toEqual({
      theme: "night",
      skin: null,
      playerName: "",
    });
  });

  it("неизвестная тема заменяется темой по умолчанию", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: "pink" }));

    expect(loadSettings().theme).toBe("aurora");
  });

  it("имя игрока из прежнего хранилища переносится в настройки", () => {
    localStorage.setItem("tetris-player-name", "Старое");

    expect(loadSettings().playerName).toBe("Старое");
  });

  it("слишком длинное имя обрезается при загрузке и в reducer", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ playerName: "АбвгдеёжзиКл" }),
    );

    expect(loadSettings().playerName).toBe("Абвгдеёжзи");
    expect(
      settingsReducer(DEFAULT_SETTINGS, {
        type: "setPlayerName",
        name: "АбвгдеёжзиКл",
      }).playerName,
    ).toBe("Абвгдеёжзи");
  });

  it("reducer не мутирует состояние", () => {
    const next = settingsReducer(DEFAULT_SETTINGS, {
      type: "setTheme",
      theme: "night",
    });

    expect(next.theme).toBe("night");
    expect(DEFAULT_SETTINGS.theme).toBe("aurora");
  });
});
