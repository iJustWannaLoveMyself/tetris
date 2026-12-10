import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SETTINGS_KEY } from "../settings/settings";
import { renderWithProviders } from "../test/renderWithProviders";
import { PlayerName } from "./PlayerName";

const nameField = () => screen.getByLabelText("ИГРОК");
const savedName = () =>
  JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}").playerName;

describe("PlayerName", () => {
  it("показывает сохранённое имя", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ playerName: "Аня" }));

    renderWithProviders(<PlayerName />);

    expect(nameField()).toHaveValue("Аня");
  });

  it("введённое имя запоминается", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PlayerName />);

    await user.type(nameField(), "Мария");

    expect(nameField()).toHaveValue("Мария");
    expect(savedName()).toBe("Мария");
  });

  it("имя не длиннее десяти символов", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PlayerName />);

    await user.type(nameField(), "АбвгдеёжзиКл");

    expect(nameField()).toHaveValue("Абвгдеёжзи");
  });

  it("имя, сохранённое прежней версией, не пропадает", () => {
    localStorage.setItem("tetris-player-name", "Старое");

    renderWithProviders(<PlayerName />);

    expect(nameField()).toHaveValue("Старое");
  });
});
