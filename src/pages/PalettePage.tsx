import { Link, Navigate, useParams } from "react-router";
import {
  MAX_QUERY_LENGTH,
  MIN_QUERY_LENGTH,
  isValidQuery,
  normalizeQuery,
} from "../api/palettes";
import { PaletteColors } from "../components/PaletteColors";
import { getPaletteState } from "../hooks/paletteState";
import { usePalette } from "../hooks/usePalette";
import { useSettings } from "../settings/SettingsContext";

type NotFoundReason = "invalid" | "gone";

function PaletteNotFound({
  query,
  reason,
}: {
  query: string;
  reason: NotFoundReason;
}) {
  const message =
    reason === "gone"
      ? `Возможно, ссылка устарела: по запросу «${query}» палитра больше не находится.`
      : `Адрес палитры указан неверно: название должно содержать от ${MIN_QUERY_LENGTH} до ${MAX_QUERY_LENGTH} символов.`;
  return (
    <section className="sidebar page-panel">
      <title>Такой палитры нет — Тетрис</title>
      <h1 tabIndex={-1}>Такой палитры нет</h1>
      <p>{message}</p>
      <div className="page-links">
        <Link to="/palettes">К поиску палитр</Link>
        <Link to="/">Перейти к игре</Link>
      </div>
    </section>
  );
}

export function PalettePage() {
  const { query = "" } = useParams();
  const normalized = normalizeQuery(query);
  const needsRedirect = query !== normalized && isValidQuery(normalized);
  const isValid = isValidQuery(query);
  const palette = usePalette(isValid ? query : null);
  const { settings, dispatch } = useSettings();
  const state = getPaletteState(palette);

  if (needsRedirect) {
    return (
      <Navigate to={`/palettes/${encodeURIComponent(normalized)}`} replace />
    );
  }
  if (!isValid) {
    return <PaletteNotFound query={query} reason="invalid" />;
  }
  if (state.kind === "empty") {
    return <PaletteNotFound query={query} reason="gone" />;
  }

  const searchLink = `/palettes?q=${encodeURIComponent(query)}`;
  const isApplied = settings.skin?.query === query;

  function renderBody() {
    if (state.kind === "loading") {
      return <p role="status">Загружаем палитру…</p>;
    }
    if (state.kind === "offline" || state.kind === "error") {
      return (
        <div className="palette-message" role="alert">
          <p>
            {state.kind === "offline"
              ? "Нет подключения к сети. Палитра загрузится, когда сеть появится."
              : "Не удалось загрузить палитру"}
          </p>
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.blur();
              void palette.refetch();
            }}
          >
            Повторить
          </button>
        </div>
      );
    }
    if (state.kind !== "ready") return null;
    return (
      <>
        <PaletteColors palette={state.palette} />
        <div className="page-links">
          <button
            type="button"
            disabled={isApplied}
            onClick={(event) => {
              event.currentTarget.blur();
              dispatch({ type: "setSkin", skin: { query } });
            }}
          >
            Применить
          </button>
          <Link to={searchLink}>К результатам поиска</Link>
        </div>
      </>
    );
  }

  return (
    <section className="sidebar page-panel">
      <title>{`Палитра ${query} — Тетрис`}</title>
      <h1 tabIndex={-1}>Палитра «{query}»</h1>
      {renderBody()}
      {state.kind !== "ready" && (
        <div className="page-links">
          <Link to="/palettes">К поиску палитр</Link>
        </div>
      )}
    </section>
  );
}
