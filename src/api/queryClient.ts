import { QueryClient } from "@tanstack/react-query";

export function createQueryClient(staleTime = 30_000): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
    },
  });
}
