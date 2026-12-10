import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_KEY } from "../settings/settings";
import {
  catalogBody,
  deferred,
  jsonResponse,
  queryOf,
  stubPartner,
} from "../test/fetchMock";
import { renderWithProviders } from "../test/renderWithProviders";
import { PalettePicker } from "./PalettePicker";
import { onlineManager } from "@tanstack/react-query";

afterEach(() => onlineManager.setOnline(true));

const searchField = () => screen.getByLabelText("Поиск цвета");

describe("PalettePicker", () => {
  it("показывает загрузку, затем цвета палитры", async () => {
    const response = deferred<Response>();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => response.promise),
    );

    renderWithProviders(<PalettePicker />);

    expect(screen.getByText("Загружаем палитру…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Применить" })).toBeDisabled();

    response.resolve(jsonResponse(catalogBody("blue")));

    expect(await screen.findByText("blue-1")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
  });

  it("офлайн: вместо вечной загрузки сообщение и «Повторить», после возврата сети — палитра", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    onlineManager.setOnline(false);

    renderWithProviders(<PalettePicker />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Нет подключения к сети",
    );
    expect(screen.queryByText("Загружаем палитру…")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Повторить" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Применить" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(jsonResponse(catalogBody("blue")));
    act(() => onlineManager.setOnline(true));

    expect(await screen.findByText("blue-1")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("после ошибки сервера «Повторить» загружает палитру без перезагрузки", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(jsonResponse(catalogBody("blue")));
    vi.stubGlobal("fetch", fetchMock);

    renderWithProviders(<PalettePicker />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось загрузить палитру",
    );
    await user.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByText("blue-1")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("повтор после ответа неожиданного формата показывает загрузку", async () => {
    const user = userEvent.setup();
    const retry = deferred<Response>();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ colors: [{ foo: 1 }] }))
      .mockReturnValueOnce(retry.promise);
    vi.stubGlobal("fetch", fetchMock);

    renderWithProviders(<PalettePicker />);
    await user.click(await screen.findByRole("button", { name: "Повторить" }));

    expect(screen.getByText("Загружаем палитру…")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    retry.resolve(jsonResponse(catalogBody("blue")));
    expect(await screen.findByText("blue-1")).toBeInTheDocument();
  });

  it("сетевая ошибка не роняет приложение", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    renderWithProviders(<PalettePicker />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Повторить" }),
    ).toBeInTheDocument();
  });

  it("ответ неожиданного формата показывает ошибку, а не падает", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ colors: [{ foo: 1 }] })),
    );

    renderWithProviders(<PalettePicker />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось загрузить палитру",
    );
  });

  it("если партнёр ничего не нашёл, показывает «Ничего не найдено»", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ colors: [] })),
    );

    renderWithProviders(<PalettePicker />);

    expect(await screen.findByText("Ничего не найдено")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Применить" })).toBeDisabled();
  });

  it("слишком короткий запрос не уходит партнёру", async () => {
    const fetchMock = stubPartner();
    renderWithProviders(<PalettePicker />);
    await screen.findByText("blue-1");
    fetchMock.mockClear();

    vi.useFakeTimers();
    try {
      fireEvent.change(searchField(), { target: { value: "b" } });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      expect(
        screen.getByText(/Введите от 2 до 30 символов/),
      ).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("пока вводится новый запрос, цвета прежнего запроса не показываются", async () => {
    const user = userEvent.setup();
    stubPartner();

    renderWithProviders(<PalettePicker />);
    await screen.findByText("blue-1");

    await user.clear(searchField());
    await user.type(searchField(), "red");

    expect(screen.getByText("Загружаем палитру…")).toBeInTheDocument();
    expect(screen.queryByText("blue-1")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Применить" })).toBeDisabled();
    expect(await screen.findByText("red-1")).toBeInTheDocument();
  });

  it("при быстрой смене запроса остаются данные последнего запроса", async () => {
    const user = userEvent.setup();
    const slow = deferred<Response>();
    const fast = deferred<Response>();
    const fetchMock = vi.fn((input: RequestInfo | URL): Promise<Response> => {
      const query = queryOf(input);
      if (query === "dark") return slow.promise;
      if (query === "light") return fast.promise;
      return Promise.resolve(jsonResponse(catalogBody("blue")));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithProviders(<PalettePicker />);
    await screen.findByText("blue-1");

    await user.clear(searchField());
    await user.type(searchField(), "dark");
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("name=dark"),
        expect.anything(),
      ),
    );
    await user.clear(searchField());
    await user.type(searchField(), "light");

    fast.resolve(jsonResponse(catalogBody("light")));
    expect(await screen.findByText("light-1")).toBeInTheDocument();

    await act(async () => {
      slow.resolve(jsonResponse(catalogBody("dark")));
      await slow.promise;
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getByText("light-1")).toBeInTheDocument();
    expect(screen.queryByText("dark-1")).not.toBeInTheDocument();
  });

  it("«Применить» сохраняет запрос игрока в настройках", async () => {
    const user = userEvent.setup();
    stubPartner();

    renderWithProviders(<PalettePicker />);
    await screen.findByText("blue-1");
    await user.clear(searchField());
    await user.type(searchField(), "Dark");
    await screen.findByText("dark-1");
    await user.click(screen.getByRole("button", { name: "Применить" }));

    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    expect(saved.skin).toEqual({ query: "dark" });
  });
});
