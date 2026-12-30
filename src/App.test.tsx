import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { AppProviders } from "./AppProviders";
import { createQueryClient } from "./api/queryClient";
import { useGame } from "./game/GameContext";
import { saveGame } from "./game/storage";
import { Tetris } from "./game/tetris";
import { convertPositionToIndex as at } from "./game/utilities";
import { SETTINGS_KEY } from "./settings/settings";
import { useSettings } from "./settings/SettingsContext";
import {
  catalogBody,
  deferred,
  jsonResponse,
  stubPartner,
} from "./test/fetchMock";
import { createGame } from "./test/gameFactory";
import { waitFor } from "@testing-library/react";
import { cellStates, hasState } from "./test/cells";

vi.mock("./api/palettes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api/palettes")>()),
  PALETTE_REFRESH_MS: 50,
}));

function renderApp(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders client={createQueryClient()}>
        <App />
      </AppProviders>
    </MemoryRouter>,
  );
}

const getCells = () =>
  Array.from(screen.getByRole("img", { name: "Игровое поле" }).children);

const pieceVar = (name: string) =>
  screen.getByRole("main").style.getPropertyValue(name);

describe("App", () => {
  describe("управление с клавиатуры", () => {
    function startWith(piece: "O" | "I") {
      vi.stubGlobal(
        "requestAnimationFrame",
        vi.fn(() => 0),
      );
      stubPartner();
      saveGame(createGame({ piece, row: 0, column: 4 }));
      renderApp();
    }

    it("стрелки двигают фигуру, пробел роняет её на дно", async () => {
      const user = userEvent.setup();
      startWith("O");
      expect(cellStates(getCells()[at(0, 4)])).toContain("O");

      await user.keyboard("{ArrowLeft}");
      expect(getCells()[at(0, 3)]).toHaveAttribute("data-cell", hasState("O"));
      expect(getCells()[at(0, 5)]).not.toHaveAttribute(
        "data-cell",
        hasState("O"),
      );

      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(getCells()[at(0, 5)]).toHaveAttribute("data-cell", hasState("O"));

      await user.keyboard(" ");
      expect(getCells()[at(19, 5)]).toHaveAttribute("data-cell", hasState("O"));
      expect(getCells()[at(19, 6)]).toHaveAttribute("data-cell", hasState("O"));
    });

    it("стрелка вверх поворачивает фигуру", async () => {
      const user = userEvent.setup();
      startWith("I");
      expect(cellStates(getCells()[at(1, 4)])).toContain("I");
      expect(cellStates(getCells()[at(1, 7)])).toContain("I");
      expect(cellStates(getCells()[at(0, 6)])).not.toContain("I");

      await user.keyboard("{ArrowUp}");

      for (const row of [0, 1, 2, 3]) {
        expect(cellStates(getCells()[at(row, 6)])).toContain("I");
      }
      expect(cellStates(getCells()[at(1, 4)])).not.toContain("I");
    });

    it("клавиши в поле имени игрока не управляют игрой", async () => {
      const user = userEvent.setup();
      startWith("O");

      await user.click(screen.getByLabelText("ИГРОК"));
      await user.keyboard("{ArrowLeft}");

      expect(cellStates(getCells()[at(0, 4)])).toContain("O");
      expect(cellStates(getCells()[at(0, 3)])).not.toContain("O");
    });

    it("на других страницах клавиши игру не двигают, прогресс сохраняется", async () => {
      const user = userEvent.setup();
      vi.stubGlobal(
        "requestAnimationFrame",
        vi.fn(() => 0),
      );
      stubPartner();
      saveGame(createGame({ piece: "O", row: 0, column: 4, score: 300 }));
      renderApp();

      await user.click(screen.getByRole("link", { name: "Палитры" }));
      await user.keyboard("{ArrowLeft}");
      await user.click(screen.getByRole("link", { name: "Игра" }));

      expect(cellStates(getCells()[at(0, 4)])).toContain("O");
      expect(cellStates(getCells()[at(0, 3)])).not.toContain("O");
      expect(screen.getByText("300")).toBeInTheDocument();
    });
  });

  it("выбранная палитра партнёра красит фигуры", async () => {
    stubPartner();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "aurora", skin: { query: "dark" } }),
    );

    renderApp();

    await waitFor(() => expect(pieceVar("--piece-I")).toBe("#0000ff"));
    const expected = {
      J: "#0101ff",
      L: "#0202ff",
      O: "#0303ff",
      S: "#0404ff",
      Z: "#0505ff",
      T: "#0606ff",
    };
    for (const [piece, hex] of Object.entries(expected)) {
      expect(pieceVar(`--piece-${piece}`)).toBe(hex);
    }
  });

  it("без выбранной палитры игра остаётся на стандартных цветах", () => {
    stubPartner();
    renderApp();

    expect(pieceVar("--piece-I")).toBe("");
  });

  it("палитры, которой больше нет у партнёра: игра работает, прогресс не потерян", async () => {
    const saved = new Tetris();
    saved.score = 300;
    saveGame(saved);
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "aurora", skin: { query: "dark" } }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 404 })),
    );

    renderApp();

    expect(await screen.findByText(/палитра недоступна/)).toBeInTheDocument();
    expect(pieceVar("--piece-I")).toBe("");
    expect(
      screen.getByRole("img", { name: "Игровое поле" }),
    ).toBeInTheDocument();
    expect(screen.getByText("300")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}").skin).toEqual(
      {
        query: "dark",
      },
    );
  });

  it("партнёр поменял палитру — игрок видит новую без перезагрузки", async () => {
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 0),
    );
    const updated = {
      colors: Array.from({ length: 7 }, (_, i) => ({
        name: `new-${i}`,
        hex: "#00ff00",
      })),
    };
    const release = deferred<void>();
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) return jsonResponse(catalogBody("old"));
        await release.promise;
        return jsonResponse(updated);
      }),
    );
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "aurora", skin: { query: "dark" } }),
    );

    renderApp();
    await waitFor(() => expect(pieceVar("--piece-I")).toBe("#0000ff"));

    release.resolve();
    await waitFor(() => expect(pieceVar("--piece-I")).toBe("#00ff00"));
  });

  it("тема применяется ко всей странице и сохраняется", async () => {
    const user = userEvent.setup();
    stubPartner();

    renderApp();
    await user.click(screen.getByRole("checkbox", { name: "Ночная тема" }));

    expect(document.documentElement).toHaveAttribute("data-theme", "night");
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}").theme).toBe(
      "night",
    );
  });

  it("новый компонент получает игру и настройки без props через промежуточные компоненты", () => {
    function Probe() {
      const { game } = useGame();
      const { settings } = useSettings();
      return (
        <p>
          Probe: {game.score} {settings.theme}
        </p>
      );
    }
    stubPartner();

    render(
      <MemoryRouter>
        <AppProviders client={createQueryClient()}>
          <div>
            <section>
              <Probe />
            </section>
          </div>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByText("Probe: 0 aurora")).toBeInTheDocument();
  });
});
