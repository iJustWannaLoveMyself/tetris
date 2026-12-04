import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createQueryClient } from "../api/queryClient";
import { SettingsProvider } from "../settings/SettingsContext";

export function renderWithProviders(ui: ReactElement) {
  const client = createQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <SettingsProvider>{ui}</SettingsProvider>
    </QueryClientProvider>,
  );
}
