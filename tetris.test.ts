import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  clearSavedGame,
  loadGame,
  loadHighScore,
  saveGame,
} from "./src/game/storage";
import { Tetris } from "./src/game/tetris";
import { PLAYFIELD_COLUMNS, TETROMINOES } from "./src/game/utilities";
import type { PlayfieldCell, TetrominoName } from "./src/game/utilities";

const I_VERTICAL = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];

function setPiece(
    game: Tetris,
    name: TetrominoName,
    row: number,
    column: number,
    matrix = TETROMINOES[name],
): void {
  game.tetromino = {
    name,
    matrix,
    row,
    column,
    ghostRow: row,
    ghostColumn: column,
  };
  game.calculateGhostPosition();
}

function fillRow(game: Tetris, row: number, emptyColumns: number[] = []): void {
  game.playfield[row] = Array.from(
      { length: PLAYFIELD_COLUMNS },
      (_, column): PlayfieldCell => (emptyColumns.includes(column) ? 0 : "J"),
  );
}

describe("Правила", () => {
  it("Метод moveTetrominoLeft смещает фигуру влево и не выводит её за границу поля", () => {
    const game = new Tetris();
    const initialColumn = game.tetromino.column;

    game.moveTetrominoLeft();
    expect(game.tetromino.column).toBe(initialColumn - 1);

    for (let i = 0; i < 10; i++) {
      game.moveTetrominoLeft();
    }

    const minColumnAfterWallHit = game.tetromino.column;

    game.moveTetrominoLeft();
    expect(game.tetromino.column).toBe(minColumnAfterWallHit);

    const matrixSize = game.tetromino.matrix.length;
    for (let row = 0; row < matrixSize; row++) {
      for (let column = 0; column < matrixSize; column++) {
        if (game.tetromino.matrix[row][column]) {
          const absoluteColumn = game.tetromino.column + column;
          expect(absoluteColumn).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("Метод rotateTetromino изменяет матрицу текущей фигуры", () => {
    const game = new Tetris();
    const oldMatrix = JSON.stringify(game.tetromino.matrix);
    game.rotateTetromino();
    const newMatrix = JSON.stringify(game.tetromino.matrix);

    if (game.tetromino.name !== "O") {
      expect(newMatrix).not.toBe(oldMatrix);
    } else {
      expect(newMatrix).toBe(oldMatrix);
    }
  });

  it("Метод dropTetrominoDown фиксирует фигуру и генерирует новую", () => {
    const game = new Tetris();
    const previousTetromino = game.tetromino;

    game.dropTetrominoDown();

    expect(game.tetromino).not.toBe(previousTetromino);
  });
});

describe("Очистка линий", () => {
  it("две заполненные линии удаляются, строки выше сдвигаются на две вниз", () => {
    const game = new Tetris();
    fillRow(game, 18, [9]);
    fillRow(game, 19, [9]);
    game.playfield[15][0] = "Z";
    setPiece(game, "I", 16, 7, I_VERTICAL);

    game.dropTetrominoDown();

    expect(game.score).toBe(300);
    expect(game.playfield[19][0]).toBe(0);
    expect(game.playfield[19][9]).toBe("I");
    expect(game.playfield[18][9]).toBe("I");
    expect(game.playfield[17][0]).toBe("Z");
    expect(game.playfield[15][0]).toBe(0);
  });

  it("четыре линии (тетрис) удаляются за один ход", () => {
    const game = new Tetris();
    for (let row = 16; row <= 19; row++) {
      fillRow(game, row, [9]);
    }
    game.playfield[15][0] = "Z";
    setPiece(game, "I", 16, 7, I_VERTICAL);

    game.dropTetrominoDown();

    expect(game.score).toBe(800);
    expect(game.playfield[19][0]).toBe("Z");
    expect(game.playfield.slice(0, 19).flat().every((cell) => cell === 0)).toBe(
        true,
    );
  });

  it("несмежные линии удаляются, а неполная строка между ними остаётся", () => {
    const game = new Tetris();
    fillRow(game, 17, [9]);
    fillRow(game, 18, [0, 9]);
    fillRow(game, 19, [9]);
    setPiece(game, "I", 16, 7, I_VERTICAL);

    game.dropTetrominoDown();

    expect(game.score).toBe(300);
    expect(game.playfield[19][0]).toBe(0);
    expect(game.playfield[19][1]).toBe("J");
    expect(game.playfield[19][9]).toBe("I");
    expect(game.playfield[18][9]).toBe("I");
    expect(game.playfield[17].every((cell) => cell === 0)).toBe(true);
  });

  it("неполные строки не удаляются", () => {
    const game = new Tetris();
    fillRow(game, 19, [0, 9]);
    game.playfield[19][9] = "J";
    setPiece(game, "O", 18, 4);

    game.dropTetrominoDown();

    expect(game.score).toBe(0);
    expect(game.playfield[19][1]).toBe("J");
    expect(game.playfield[19][0]).toBe(0);
  });
});

describe("Начисление очков", () => {
  it.each([
    [1, 100],
    [2, 300],
    [3, 500],
    [4, 800],
  ])("за %i линий начисляется %i очков", (lines, points) => {
    const game = new Tetris();

    game.calculateScore(lines);

    expect(game.score).toBe(points);
  });

  it("очки накапливаются от хода к ходу", () => {
    const game = new Tetris();

    game.calculateScore(1);
    game.calculateScore(2);

    expect(game.score).toBe(400);
  });

  it("пока линий нет, очки не начисляются", () => {
    const game = new Tetris();

    game.dropTetrominoDown();

    expect(game.score).toBe(0);
  });

  it("рекорд растёт вместе со счётом, когда счёт его превышает", () => {
    const game = new Tetris(500);

    game.calculateScore(4);

    expect(game.score).toBe(800);
    expect(game.highScore).toBe(800);
  });

  it("рекорд не снижается, пока счёт его не превысил", () => {
    const game = new Tetris(1000);

    game.calculateScore(1);

    expect(game.score).toBe(100);
    expect(game.highScore).toBe(1000);
  });
});

describe("Столкновения с установленными блоками", () => {
  it("фигура не сдвигается влево в установленный блок", () => {
    const game = new Tetris();
    setPiece(game, "O", 10, 4);
    game.playfield[10][3] = "J";

    game.moveTetrominoLeft();

    expect(game.tetromino.column).toBe(4);
  });

  it("фигура не сдвигается вправо в установленный блок", () => {
    const game = new Tetris();
    setPiece(game, "O", 10, 4);
    game.playfield[10][6] = "J";

    game.moveTetrominoRight();

    expect(game.tetromino.column).toBe(4);
  });

  it("призрак и жёсткое падение останавливаются на установленном блоке", () => {
    const game = new Tetris();
    game.playfield[12][4] = "J";
    setPiece(game, "O", 8, 4);

    expect(game.tetromino.ghostRow).toBe(10);

    game.dropTetrominoDown();

    expect(game.playfield[10][4]).toBe("O");
    expect(game.playfield[11][5]).toBe("O");
    expect(game.playfield[12][4]).toBe("J");
  });

  it("moveTetrominoDown фиксирует фигуру, если снизу занято, и создаёт новую", () => {
    const game = new Tetris();
    game.playfield[12][4] = "J";
    setPiece(game, "O", 10, 4);
    const previousTetromino = game.tetromino;

    game.moveTetrominoDown();

    expect(game.playfield[10][4]).toBe("O");
    expect(game.playfield[11][5]).toBe("O");
    expect(game.tetromino).not.toBe(previousTetromino);
  });

  it("поворот отменяется, если новая клетка фигуры попадает на установленный блок", () => {
    const game = new Tetris();
    game.playfield[12][5] = "J";
    setPiece(game, "T", 10, 4);
    const matrixBefore = JSON.stringify(game.tetromino.matrix);

    game.rotateTetromino();

    expect(JSON.stringify(game.tetromino.matrix)).toBe(matrixBefore);
  });
});

describe("Завершение игры", () => {
  it("новая игра не завершена, и обычная посадка фигуры её не завершает", () => {
    const game = new Tetris();
    expect(game.isGameOver).toBe(false);

    game.dropTetrominoDown();

    expect(game.isGameOver).toBe(false);
  });

  it("игра заканчивается, если фигура фиксируется выше видимого поля", () => {
    const game = new Tetris();
    game.playfield[0][4] = "J";
    setPiece(game, "O", -2, 4);

    game.moveTetrominoDown();

    expect(game.isGameOver).toBe(true);
  });

  it("игра заканчивается, когда стопка фигур доходит до верха поля", () => {
    const game = new Tetris();
    let drops = 0;

    while (!game.isGameOver && drops < 100) {
      game.dropTetrominoDown();
      drops++;
    }

    expect(game.isGameOver).toBe(true);
  });
});

const SAVE_KEY = "tetris-save";

class MemoryStorage {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

interface RawSave {
  playfield: unknown[][];
  tetromino: { name: unknown; matrix: unknown; row: unknown; column: unknown };
  nextQueue: unknown[];
  isGameOver: unknown;
  score: unknown;
}

function createValidSave(): RawSave {
  return JSON.parse(JSON.stringify(new Tetris())) as RawSave;
}

describe("Сохранение игры", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("сохранённая игра восстанавливается с тем же состоянием", () => {
    const game = new Tetris();
    game.playfield[19][0] = "L";
    game.moveTetrominoLeft();
    game.moveTetrominoDown();
    game.moveTetrominoDown();
    game.score = 300;
    saveGame(game);

    const loaded = loadGame();

    expect(loaded.playfield).toEqual(game.playfield);
    expect(loaded.score).toBe(300);
    expect(loaded.nextQueue).toEqual(game.nextQueue);
    expect(loaded.tetromino.name).toBe(game.tetromino.name);
    expect(loaded.tetromino.row).toBe(game.tetromino.row);
    expect(loaded.tetromino.column).toBe(game.tetromino.column);
    expect(loaded.tetromino.matrix).toEqual(game.tetromino.matrix);
  });

  it("после загрузки пересчитывается положение призрака", () => {
    const game = new Tetris();
    game.moveTetrominoDown();
    saveGame(game);

    const loaded = loadGame();

    expect(loaded.tetromino.ghostRow).toBe(game.tetromino.ghostRow);
    expect(loaded.tetromino.ghostColumn).toBe(game.tetromino.ghostColumn);
  });

  it("рекорд сохраняется и подхватывается при загрузке", () => {
    const game = new Tetris();
    game.calculateScore(4);
    saveGame(game);

    expect(loadHighScore()).toBe(800);
    expect(loadGame().highScore).toBe(800);
  });

  it("завершённая игра не сохраняется, но рекорд остаётся", () => {
    const game = new Tetris();
    game.calculateScore(1);
    game.isGameOver = true;

    saveGame(game);

    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(loadHighScore()).toBe(100);
  });

  it("clearSavedGame удаляет сохранение", () => {
    saveGame(new Tetris());
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();

    clearSavedGame();

    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it("без сохранения начинается новая игра", () => {
    const game = loadGame();

    expect(game.score).toBe(0);
    expect(game.isGameOver).toBe(false);
    expect(game.playfield.flat().every((cell) => cell === 0)).toBe(true);
  });

  it.each<[string, string]>([
    ["не JSON", "{{{ это не json"],
    ["null", "null"],
    ["массив", "[]"],
    ["пустой объект", "{}"],
  ])("испорченное сохранение (%s) → новая игра без ошибок", (_name, raw) => {
    localStorage.setItem(SAVE_KEY, raw);

    const game = loadGame();

    expect(game.score).toBe(0);
    expect(game.isGameOver).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it.each<[string, (save: RawSave) => void]>([
    [
      "отрицательный счёт",
      (save) => {
        save.score = -5;
      },
    ],
    [
      "счёт — строка",
      (save) => {
        save.score = "100";
      },
    ],
    [
      "неизвестная фигура",
      (save) => {
        save.tetromino.name = "X";
      },
    ],
    [
      "мусор в поле",
      (save) => {
        save.playfield[3][3] = "Q";
      },
    ],
    [
      "короткое поле",
      (save) => {
        save.playfield = save.playfield.slice(0, 5);
      },
    ],
    [
      "очередь из одной фигуры",
      (save) => {
        save.nextQueue = ["I"];
      },
    ],
  ])("повреждённые поля (%s) → новая игра без ошибок", (_name, corrupt) => {
    const save = createValidSave();
    corrupt(save);
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));

    const game = loadGame();

    expect(game.score).toBe(0);
    expect(game.isGameOver).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it("недоступный localStorage не ломает сохранение и загрузку", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    });

    expect(() => saveGame(new Tetris())).not.toThrow();
    expect(() => clearSavedGame()).not.toThrow();
    expect(loadGame().score).toBe(0);
  });
});
