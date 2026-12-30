import { PalettePicker } from "../components/PalettePicker";

export function PalettesPage() {
  return (
    <div className="sidebar page-panel">
      <title>Палитры — Тетрис</title>
      <h1 tabIndex={-1}>Палитры</h1>
      <PalettePicker />
    </div>
  );
}
