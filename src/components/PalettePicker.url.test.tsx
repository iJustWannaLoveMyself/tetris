import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { stubPartner } from "../test/fetchMock";
import { renderWithProviders } from "../test/renderWithProviders";
import { PalettePicker } from "./PalettePicker";

const field = () => screen.getByLabelText("Поиск цвета");
const location = () => screen.getByTestId("location");

describe("PalettePicker и адрес", () => {
  it("запрос из адреса попадает в поле и по нему идёт поиск", async () => {
    stubPartner();

    renderWithProviders(<PalettePicker />, { route: "/palettes?q=dark" });

    expect(field()).toHaveValue("dark");
    expect(await screen.findByText("dark-1")).toBeInTheDocument();
  });

  it("введённый запрос записывается в адрес", async () => {
    const user = userEvent.setup();
    stubPartner();
    renderWithProviders(<PalettePicker />, { route: "/palettes" });

    await user.clear(field());
    await user.type(field(), "red");

    await waitFor(() =>
      expect(location()).toHaveTextContent("/palettes?q=red"),
    );
    expect(await screen.findByText("red-1")).toBeInTheDocument();
  });

  it("без запроса в адресе поле берёт запрос по умолчанию и записывает его в адрес", async () => {
    stubPartner();

    renderWithProviders(<PalettePicker />, { route: "/palettes" });

    expect(field()).toHaveValue("blue");
    await waitFor(() =>
      expect(location()).toHaveTextContent(/^\/palettes\?q=blue$/),
    );
    await screen.findByText("blue-1");
  });

  it("очищенное поле остаётся пустым и не заполняется запросом по умолчанию", async () => {
    const user = userEvent.setup();
    stubPartner();
    renderWithProviders(<PalettePicker />, { route: "/palettes?q=dark" });

    await user.clear(field());

    expect(field()).toHaveValue("");
    await waitFor(() =>
      expect(location()).toHaveTextContent(/^\/palettes\?q=$/),
    );
  });

  it("у найденной палитры есть ссылка на её страницу", async () => {
    stubPartner();

    renderWithProviders(<PalettePicker />, { route: "/palettes?q=dark" });

    const link = await screen.findByRole("link", { name: "Открыть палитру" });
    expect(link).toHaveAttribute("href", "/palettes/dark");
  });
});
