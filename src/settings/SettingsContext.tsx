import { createContext, use, useEffect, useMemo, useReducer } from "react";
import type { Dispatch, ReactNode } from "react";
import { loadSettings, saveSettings, settingsReducer } from "./settings";
import type { Settings, SettingsAction } from "./settings";

interface SettingsContextValue {
  settings: Settings;
  dispatch: Dispatch<SettingsAction>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, dispatch] = useReducer(
    settingsReducer,
    undefined,
    loadSettings,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const value = useMemo(() => ({ settings, dispatch }), [settings]);
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings(): SettingsContextValue {
  const value = use(SettingsContext);
  if (value === null) throw new Error("Нет SettingsProvider выше в дереве");
  return value;
}
