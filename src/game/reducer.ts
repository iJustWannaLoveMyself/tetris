import type { GameAction } from "./actions";
import { Tetris } from "./tetris";

export function gameReducer(state: Tetris, action: GameAction): Tetris {
  if (action.type === "restart") {
    return new Tetris(state.highScore);
  }
  if (state.isGameOver) return state;

  const next = state.clone();
  switch (action.type) {
    case "tick":
    case "moveDown":
      next.moveTetrominoDown();
      break;
    case "moveLeft":
      next.moveTetrominoLeft();
      break;
    case "moveRight":
      next.moveTetrominoRight();
      break;
    case "rotate":
      next.rotateTetromino();
      break;
    case "hardDrop":
      next.dropTetrominoDown();
      break;
    default: {
      const unreachable: never = action;
      throw new Error(`Неизвестное действие: ${JSON.stringify(unreachable)}`);
    }
  }
  return next;
}
