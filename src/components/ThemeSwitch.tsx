import { useSettings } from "../settings/SettingsContext";

export function ThemeSwitch() {
  const { settings, dispatch } = useSettings();
  return (
    <label className="theme-switch">
      <input
        type="checkbox"
        checked={settings.theme === "night"}
        onChange={(event) =>
          dispatch({
            type: "setTheme",
            theme: event.target.checked ? "night" : "aurora",
          })
        }
      />
      Ночная тема
    </label>
  );
}
