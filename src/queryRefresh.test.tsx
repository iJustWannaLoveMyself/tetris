import { act, render, screen, waitFor } from "@testing-library/react";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { AppProviders } from "./AppProviders";
import { createQueryClient } from "./api/queryClient";
import { SETTINGS_KEY } from "./settings/settings";
import { catalogBody, jsonResponse } from "./test/fetchMock";

const updated = {
  colors: Array.from({ length: 7 }, (_, i) => ({
    name: `new-${i}`,
    hex: "#00ff00",
  })),
};

const pieceVar = (name: string) =>
  screen.getByRole("main").style.getPropertyValue(name);

afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
});

describe("актуализация данных партнёра", () => {
  it.each<[string, () => void]>([
    [
      "возврат на вкладку",
      () => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      },
    ],
    [
      "восстановление сети",
      () => {
        onlineManager.setOnline(false);
        onlineManager.setOnline(true);
      },
    ],
  ])("%s: палитра перезапрашивается", async (_name, trigger) => {
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 0),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(catalogBody("old")))
      .mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "aurora", skin: { query: "dark" } }),
    );

    const client = createQueryClient();
    client.setDefaultOptions({
      queries: { ...client.getDefaultOptions().queries, staleTime: 0 },
    });
    render(
      <MemoryRouter>
        <AppProviders client={client}>
          <App />
        </AppProviders>
      </MemoryRouter>,
    );

    await waitFor(() => expect(pieceVar("--piece-I")).toBe("#0000ff"));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    act(trigger);

    await waitFor(() => expect(pieceVar("--piece-I")).toBe("#00ff00"));
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
