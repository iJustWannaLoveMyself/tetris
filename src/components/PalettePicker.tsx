import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  MAX_QUERY_LENGTH,
  MIN_QUERY_LENGTH,
  PALETTE_SIZE,
  isValidQuery,
  normalizeQuery,
} from "../api/palettes";
import type { Palette } from "../api/palettes";
import { getPaletteState } from "../hooks/paletteState";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePalette } from "../hooks/usePalette";
import { useSettings } from "../settings/SettingsContext";
import { TETROMINO_NAMES } from "../game/utilities";
import { PieceIcon } from "./PieceIcon";

const DEFAULT_QUERY = "blue";
const SEARCH_DEBOUNCE_MS = 300;

function Preview({ query }: { query: UseQueryResult<Palette> }) {
  const state = getPaletteState(query);

  if (state.kind === "loading") {
    return <p role="status">Загружаем палитру…</p>;
  }
  if (state.kind === "offline") {
    return (
      <div className="palette-message" role="alert">
        <p>Нет подключения к сети. Палитра загрузится, когда сеть появится.</p>
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.blur();
            void query.refetch();
          }}
        >
          Повторить
        </button>
      </div>
    );
  }
  if (state.kind === "empty") {
    return <p role="status">Ничего не найдено</p>;
  }
  if (state.kind === "error") {
    return (
      <div className="palette-message" role="alert">
        <p>Не удалось загрузить палитру</p>
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.blur();
            void query.refetch();
          }}
        >
          Повторить
        </button>
      </div>
    );
  }
  return (
    <ul className="palette-list" aria-label="Цвета палитры">
      {state.palette.colors.map((color, index) => {
        const piece = TETROMINO_NAMES[index];
        return (
          <li key={piece}>
            <PieceIcon name={piece} color={color.hex} />
            <span>{color.name}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function PalettePicker() {
  const { settings, dispatch } = useSettings();
  const [text, setText] = useState(settings.skin?.query ?? DEFAULT_QUERY);
  const debouncedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS);

  const typed = normalizeQuery(text);
  const searched = normalizeQuery(debouncedText);
  const isTypedValid = isValidQuery(typed);
  const isSettled = typed === searched;

  const query = usePalette(isTypedValid && isSettled ? typed : null);
  const isReady =
    isTypedValid && isSettled && getPaletteState(query).kind === "ready";
  const isApplied = settings.skin?.query === typed;

  function renderPreview() {
    if (!isTypedValid) {
      return (
        <p role="status">
          Введите от {MIN_QUERY_LENGTH} до {MAX_QUERY_LENGTH} символов
        </p>
      );
    }
    if (!isSettled) return <p role="status">Загружаем палитру…</p>;
    return <Preview query={query} />;
  }

  return (
    <section className="palette-picker" aria-labelledby="palette-title">
      <h3 id="palette-title">ПАЛИТРА</h3>

      <label htmlFor="palette-query">Поиск цвета</label>
      <input
        id="palette-query"
        type="search"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Например, blue"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="palette-hint">
        Нужен запрос, по которому найдётся не меньше {PALETTE_SIZE} цветов.
      </p>

      {renderPreview()}

      <button
        type="button"
        disabled={!isReady || isApplied}
        onClick={(event) => {
          event.currentTarget.blur();
          dispatch({ type: "setSkin", skin: { query: typed } });
        }}
      >
        Применить
      </button>
      <button
        type="button"
        disabled={settings.skin === null}
        onClick={(event) => {
          event.currentTarget.blur();
          dispatch({ type: "setSkin", skin: null });
        }}
      >
        Стандартная
      </button>
    </section>
  );
}
