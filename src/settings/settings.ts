import { isValidQuery, normalizeQuery } from "../api/palettes";
import { MAX_NAME_LENGTH, loadPlayerName } from "../game/storage";

export const THEMES = ["aurora", "night"] as const;
export type Theme = (typeof THEMES)[number];

export interface Skin {
  query: string;
}

export interface Settings {
  theme: Theme;
  skin: Skin | null;
  playerName: string;
}

export type SettingsAction =
  | { type: "setTheme"; theme: Theme }
  | { type: "setSkin"; skin: Skin | null }
  | { type: "setPlayerName"; name: string };

export const SETTINGS_KEY = "tetris-settings";

export const DEFAULT_SETTINGS: Settings = {
  theme: "aurora",
  skin: null,
  playerName: "",
};

export function settingsReducer(
  state: Settings,
  action: SettingsAction,
): Settings {
  switch (action.type) {
    case "setTheme":
      return { ...state, theme: action.theme };
    case "setSkin":
      return { ...state, skin: action.skin };
    case "setPlayerName":
      return { ...state, playerName: action.name.slice(0, MAX_NAME_LENGTH) };
    default: {
      const unreachable: never = action;
      throw new Error(`Неизвестное действие: ${JSON.stringify(unreachable)}`);
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTheme(value: unknown): value is Theme {
  return (THEMES as readonly unknown[]).includes(value);
}

function parseSkin(value: unknown): Skin | null {
  if (!isRecord(value)) return null;
  const { query } = value;
  if (typeof query !== "string") return null;
  const normalized = normalizeQuery(query);
  return isValidQuery(normalized) ? { query: normalized } : null;
}

function defaults(): Settings {
  return { ...DEFAULT_SETTINGS, playerName: loadPlayerName() };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaults();
    return {
      theme: isTheme(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
      skin: parseSkin(parsed.skin),
      playerName:
        typeof parsed.playerName === "string"
          ? parsed.playerName.slice(0, MAX_NAME_LENGTH)
          : loadPlayerName(),
    };
  } catch {
    return defaults();
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    //
  }
}
