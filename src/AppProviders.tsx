import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { createQueryClient } from "./api/queryClient";
import { GameProvider } from "./game/GameContext";
import { SettingsProvider } from "./settings/SettingsContext";

interface AppProvidersProps {
  children: ReactNode;
  client?: QueryClient;
}

export function AppProviders({ children, client }: AppProvidersProps) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <GameProvider>{children}</GameProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
