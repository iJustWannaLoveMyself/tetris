import type { Palette } from "../api/palettes";
import { TETROMINO_NAMES } from "../game/utilities";
import { PieceIcon } from "./PieceIcon";

export function PaletteColors({ palette }: { palette: Palette }) {
  return (
    <ul className="palette-list" aria-label="Цвета палитры">
      {palette.colors.map((color, index) => {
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
