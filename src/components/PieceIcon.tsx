import { TETROMINOES } from "../game/utilities";
import type { TetrominoName } from "../game/utilities";

interface PieceIconProps {
  name: TetrominoName;
  color: string;
}

export function PieceIcon({ name, color }: PieceIconProps) {
  const matrix = TETROMINOES[name];
  return (
    <div className="piece-icon" role="img" aria-label={`Фигура ${name}`}>
      <div
        className="mini-grid"
        style={{ gridTemplateColumns: `repeat(${matrix.length}, 1fr)` }}
      >
        {matrix.flatMap((line, r) =>
          line.map((filled, c) => (
            <div
              key={`${r}-${c}`}
              className={filled ? `mini-cell ${name}` : "mini-cell"}
              style={filled ? { backgroundColor: color } : undefined}
            />
          )),
        )}
      </div>
    </div>
  );
}
