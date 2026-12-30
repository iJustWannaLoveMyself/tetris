import { getCellClasses } from "../game/getCellClasses";
import { useGame } from "../game/GameContext";
import { PLAYFIELD_COLUMNS } from "../game/utilities";

export function Board() {
  const { game, gameOverElapsed } = useGame();
  const classes = getCellClasses(game, gameOverElapsed);

  return (
    <div className="grid" role="img" aria-label="Игровое поле">
      {classes.map((className, index) => (
        <div
          key={index}
          className={className || undefined}
          data-row={Math.floor(index / PLAYFIELD_COLUMNS)}
          data-col={index % PLAYFIELD_COLUMNS}
          data-cell={className || undefined}
        />
      ))}
    </div>
  );
}
