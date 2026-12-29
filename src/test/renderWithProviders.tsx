import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { createQueryClient } from "../api/queryClient";
import { SettingsProvider } from "../settings/SettingsContext";

function LocationDisplay() {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname + search}</div>;
}

interface Options {
  route?: string;
}

export function renderWithProviders(
  ui: ReactElement,
  { route = "/" }: Options = {},
) {
  const client = createQueryClient();
  return render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={client}>
        <SettingsProvider>{ui}</SettingsProvider>
      </QueryClientProvider>
      <LocationDisplay />
    </MemoryRouter>,
  );
}
