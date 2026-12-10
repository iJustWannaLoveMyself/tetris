import { Board } from "./components/Board";
import { GameStatus } from "./components/GameStatus";
import { NextQueue } from "./components/NextQueue";
import { PalettePicker } from "./components/PalettePicker";
import { PlayerName } from "./components/PlayerName";
import { ScoreBoard } from "./components/ScoreBoard";
import { SkinNotice } from "./components/SkinNotice";
import { ThemeSwitch } from "./components/ThemeSwitch";
import { useActiveSkin } from "./hooks/useActiveSkin";

export default function App() {
  const { cssVars } = useActiveSkin();

  return (
    <main className="game-wrapper" style={cssVars}>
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
      <aside className="sidebar settings-panel">
        <ThemeSwitch />
        <PalettePicker />
        <SkinNotice />
      </aside>
    </main>
  );
}
