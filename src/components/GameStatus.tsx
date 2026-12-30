import { useGame } from "../game/GameContext";

export function GameStatus() {
  const { game, isGameOverFinished } = useGame();
  if (!game.isGameOver) return null;
  return (
    <p className="game-status" role="status">
      Игра окончена
      {isGameOverFinished ? ". Нажмите любую клавишу, чтобы начать заново" : ""}
    </p>
  );
}
