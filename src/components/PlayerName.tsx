import { MAX_NAME_LENGTH } from "../game/storage";
import { useSettings } from "../settings/SettingsContext";

export function PlayerName() {
  const { settings, dispatch } = useSettings();

  return (
    <div className="player">
      <label htmlFor="player-name">ИГРОК</label>
      <input
        id="player-name"
        type="text"
        maxLength={MAX_NAME_LENGTH}
        autoComplete="off"
        placeholder="Имя"
        value={settings.playerName}
        onChange={(event) =>
          dispatch({ type: "setPlayerName", name: event.target.value })
        }
      />
    </div>
  );
}
