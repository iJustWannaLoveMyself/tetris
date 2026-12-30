import { useActiveSkin } from "../hooks/useActiveSkin";

export function SkinNotice() {
  const { status, retry } = useActiveSkin();
  if (status !== "unavailable") return null;
  return (
    <div className="palette-message" role="alert">
      <p>Выбранная палитра недоступна, используется стандартная.</p>
      <button
        type="button"
        onClick={(event) => {
          event.currentTarget.blur();
          retry();
        }}
      >
        Повторить
      </button>
    </div>
  );
}
