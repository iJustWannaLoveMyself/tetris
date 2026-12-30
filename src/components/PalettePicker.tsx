import { useEffect, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router";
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
import { PaletteColors } from "./PaletteColors";

const DEFAULT_QUERY = "blue";
const SEARCH_DEBOUNCE_MS = 300;

interface PreviewProps {
  query: UseQueryResult<Palette>;
  name: string;
}

function Preview({ query, name }: PreviewProps) {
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
    <>
      <PaletteColors palette={state.palette} />
      <Link
        className="palette-open"
        to={`/palettes/${encodeURIComponent(name)}`}
      >
        Открыть палитру
      </Link>
    </>
  );
}

interface OwnNavigationState {
  own?: boolean;
}

export function PalettePicker() {
  const { settings, dispatch } = useSettings();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get("q");
  const fallbackQuery = settings.skin?.query ?? DEFAULT_QUERY;

  const [text, setText] = useState(urlQuery ?? fallbackQuery);
  const debouncedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    const state = location.state as OwnNavigationState | null;
    if (state?.own) return;
    setText(urlQuery ?? fallbackQuery);
  }, [location.key, urlQuery, fallbackQuery, location.state]);

  useEffect(() => {
    if (urlQuery !== null) return;
    setSearchParams(
      { q: fallbackQuery },
      { replace: true, state: { own: true } satisfies OwnNavigationState },
    );
  }, [urlQuery, fallbackQuery, setSearchParams]);

  function handleChange(next: string) {
    setText(next);
    setSearchParams(
      { q: next },
      {
        replace: true,
        state: { own: true } satisfies OwnNavigationState,
      },
    );
  }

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
    return <Preview query={query} name={typed} />;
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
        onChange={(event) => handleChange(event.target.value)}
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
