import { useSettings } from "../settings/SettingsContext";
import { paletteToCssVars } from "../settings/paletteVars";
import type { PaletteVars } from "../settings/paletteVars";
import { getPaletteState } from "./paletteState";
import { usePalette } from "./usePalette";

export type ActiveSkin =
  | { status: "default" | "loading"; cssVars: undefined; retry: () => void }
  | { status: "unavailable"; cssVars: undefined; retry: () => void }
  | { status: "ready"; cssVars: PaletteVars; retry: () => void };

export function useActiveSkin(): ActiveSkin {
  const { settings } = useSettings();
  const query = usePalette(settings.skin?.query ?? null);
  const retry = () => {
    void query.refetch();
  };

  if (settings.skin === null) {
    return { status: "default", cssVars: undefined, retry };
  }
  const state = getPaletteState(query);
  if (state.kind === "ready") {
    return { status: "ready", cssVars: paletteToCssVars(state.palette), retry };
  }
  if (state.kind === "loading") {
    return { status: "loading", cssVars: undefined, retry };
  }
  return { status: "unavailable", cssVars: undefined, retry };
}
