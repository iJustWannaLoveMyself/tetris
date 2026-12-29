import { useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router";
import { KEY_TO_ACTION } from "../game/actions";
import { countFilledCells, getGameOverDuration } from "../game/getCellClasses";
import { gameReducer } from "../game/reducer";
import { clearSavedGame, loadGame, saveGame } from "../game/storage";
import type { Tetris } from "../game/tetris";
import { useGameOverElapsed } from "./useGameOverElapsed";

const DROP_INTERVAL_MS = 700;

export interface UseTetrisResult {
  game: Tetris;
  gameOverElapsed: number | null;
  isGameOverFinished: boolean;
}

function isTextControl(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  );
}

export function useTetris(): UseTetrisResult {
  const [game, dispatch] = useReducer(gameReducer, undefined, loadGame);
  const isGameOver = game.isGameOver;
  const isActive = useLocation().pathname === "/";

  const duration = useMemo(
    () => (isGameOver ? getGameOverDuration(countFilledCells(game)) : 0),
    [game, isGameOver],
  );
  const gameOverElapsed = useGameOverElapsed(isGameOver, duration);
  const isGameOverFinished =
    gameOverElapsed !== null && gameOverElapsed >= duration;

  useEffect(() => {
    saveGame(game);
    if (isGameOver) clearSavedGame();
  }, [game, isGameOver]);

  useEffect(() => {
    if (isGameOver || !isActive) return;

    let lastTime = performance.now();
    let sinceLastDrop = 0;
    let frameId = 0;

    const frame = (time: number) => {
      sinceLastDrop += Math.min(time - lastTime, 100);
      lastTime = time;

      if (sinceLastDrop >= DROP_INTERVAL_MS) {
        sinceLastDrop -= DROP_INTERVAL_MS;
        dispatch({ type: "tick" });
      }
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [isGameOver, isActive]);

  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTextControl(event.target)) return;

      if (isGameOver) {
        if (isGameOverFinished) dispatch({ type: "restart" });
        return;
      }

      const action = KEY_TO_ACTION[event.key];
      if (action) dispatch(action);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isGameOver, isGameOverFinished, isActive]);

  return { game, gameOverElapsed, isGameOverFinished };
}
