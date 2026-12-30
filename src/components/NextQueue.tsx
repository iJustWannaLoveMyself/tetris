import { useGame } from "../game/GameContext";
import { TETROMINOES } from "../game/utilities";

export function NextQueue() {
  const { game } = useGame();
  return (
    <div className="next-queue" role="list" aria-label="Следующие фигуры">
      {game.nextQueue.map((name) => {
        const matrix = TETROMINOES[name];
        return (
          <div
            className="next-item"
            key={name}
            role="listitem"
            aria-label={`Фигура ${name}`}
          >
            <div
              className="mini-grid"
              style={{ gridTemplateColumns: `repeat(${matrix.length}, 1fr)` }}
            >
              {matrix.flatMap((line, r) =>
                line.map((filled, c) => (
                  <div
                    key={`${r}-${c}`}
                    className={filled ? `mini-cell ${name}` : "mini-cell"}
                  />
                )),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
