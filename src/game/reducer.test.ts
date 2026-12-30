import { describe, expect, it } from "vitest";
import { gameReducer } from "./reducer";
import { Tetris } from "./tetris";

describe("gameReducer", () => {
  it("restart начинает новую игру и сохраняет рекорд", () => {
    const game = new Tetris();
    game.calculateScore(4);

    const next = gameReducer(game, { type: "restart" });

    expect(next.score).toBe(0);
    expect(next.highScore).toBe(800);
  });

  it("после конца игры действия игнорируются", () => {
    const game = new Tetris();
    game.isGameOver = true;

    expect(gameReducer(game, { type: "moveLeft" })).toBe(game);
  });

  it("не мутирует исходное состояние", () => {
    const game = new Tetris();
    const before = JSON.stringify(game);

    gameReducer(game, { type: "moveLeft" });

    expect(JSON.stringify(game)).toBe(before);
  });
});
