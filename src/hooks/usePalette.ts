import { skipToken, useQuery } from "@tanstack/react-query";
import type { Palette } from "../api/palettes";
import { PALETTE_REFRESH_MS, loadPalette } from "../api/palettes";

export function usePalette(query: string | null) {
  return useQuery<Palette>({
    queryKey: ["palette", query],
    queryFn: query ? ({ signal }) => loadPalette(query, signal) : skipToken,
    refetchInterval: PALETTE_REFRESH_MS,
  });
}
