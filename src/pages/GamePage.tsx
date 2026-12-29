import { Board } from "../components/Board";
import { GameStatus } from "../components/GameStatus";
import { NextQueue } from "../components/NextQueue";
import { PlayerName } from "../components/PlayerName";
import { ScoreBoard } from "../components/ScoreBoard";

export function GamePage() {
  return (
    <div className="game-wrapper">
      <title>Игра — Тетрис</title>
      <h1 className="visually-hidden" tabIndex={-1}>
        Тетрис
      </h1>
      <div className="game-container">
        <ScoreBoard />
        <Board />
        <GameStatus />
      </div>
      <div className="sidebar">
        <PlayerName />
        <h3>ДАЛЕЕ</h3>
        <NextQueue />
      </div>
    </div>
  );
}
