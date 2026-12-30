import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import App from "../App";
import { AppProviders } from "../AppProviders";
import { createQueryClient } from "../api/queryClient";
import { catalogBody, jsonResponse, stubPartner } from "../test/fetchMock";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders client={createQueryClient()}>
        <App />
      </AppProviders>
    </MemoryRouter>,
  );
}

describe("страницы и навигация", () => {
  it("в навигации отмечен текущий раздел", () => {
    stubPartner();

    renderAt("/palettes");

    const nav = within(screen.getByRole("navigation", { name: "Разделы" }));
    expect(nav.getByRole("link", { name: "Палитры" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(nav.getByRole("link", { name: "Игра" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("раздел «Палитры» остаётся отмеченным на странице палитры", async () => {
    stubPartner();

    renderAt("/palettes/dark");

    const nav = within(screen.getByRole("navigation", { name: "Разделы" }));
    expect(nav.getByRole("link", { name: "Палитры" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await screen.findByText("dark-1");
  });

  it("неизвестный адрес — «Такой страницы нет» и ссылка в рабочий раздел", async () => {
    const user = userEvent.setup();

    renderAt("/no-such-page");

    expect(
      screen.getByRole("heading", { level: 1, name: "Такой страницы нет" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Перейти к игре" }));
    expect(
      screen.getByRole("img", { name: "Игровое поле" }),
    ).toBeInTheDocument();
  });

  it("прямая ссылка на палитру показывает её цвета", async () => {
    stubPartner();

    renderAt("/palettes/dark");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Палитра «dark»" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("dark-1")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
  });

  it("палитры больше нет у партнёра — понятное сообщение и выход в рабочий раздел", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 404 })),
    );

    renderAt("/palettes/dark");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Такой палитры нет",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "К поиску палитр" }),
    ).toHaveAttribute("href", "/palettes");
  });

  it("некорректный адрес палитры не уходит партнёру", () => {
    renderAt("/palettes/b");

    expect(
      screen.getByRole("heading", { level: 1, name: "Такой палитры нет" }),
    ).toBeInTheDocument();
  });

  it("временная ошибка: «Повторить» грузит палитру по тому же адресу", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(jsonResponse(catalogBody("dark")));
    vi.stubGlobal("fetch", fetchMock);

    renderAt("/palettes/dark");

    await user.click(await screen.findByRole("button", { name: "Повторить" }));

    expect(await screen.findByText("dark-1")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("«Применить» на странице палитры сохраняет выбор игрока", async () => {
    const user = userEvent.setup();
    stubPartner();

    renderAt("/palettes/dark");
    await screen.findByText("dark-1");
    await user.click(screen.getByRole("button", { name: "Применить" }));

    expect(screen.getByRole("button", { name: "Применить" })).toBeDisabled();
    expect(
      JSON.parse(localStorage.getItem("tetris-settings") ?? "{}").skin,
    ).toEqual({ query: "dark" });
  });

  it("адрес в другом регистре ведёт на каноническую палитру", async () => {
    stubPartner();
    renderAt("/palettes/Dark");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Палитра «dark»" }),
    ).toBeInTheDocument();
  });

  it("слишком короткий адрес палитры — «указан неверно», а не «устарела»", () => {
    renderAt("/palettes/b");
    expect(screen.getByText(/указан неверно/)).toBeInTheDocument();
    expect(screen.queryByText(/устарела/)).not.toBeInTheDocument();
  });
});
