import { useGame } from "../game/GameContext";

export function ScoreBoard() {
  const { game } = useGame();
  return (
    <div className="score-board">
      <div>
        СЧЁТ: <span>{game.score}</span>
      </div>
      <div>
        РЕКОРД: <span>{game.highScore}</span>
      </div>
    </div>
  );
}
