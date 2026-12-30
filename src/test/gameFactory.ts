import { Tetris } from "../game/tetris";
import { TETROMINOES } from "../game/utilities";
import type { Matrix, TetrominoName } from "../game/utilities";

interface GameOptions {
  piece?: TetrominoName;
  matrix?: Matrix;
  row?: number;
  column?: number;
  queue?: TetrominoName[];
  cells?: Array<[row: number, column: number, name: TetrominoName]>;
  score?: number;
  highScore?: number;
  isGameOver?: boolean;
}

export function createGame(options: GameOptions = {}): Tetris {
  const {
    piece = "O",
    matrix = TETROMINOES[piece],
    row = -2,
    column = 4,
    queue = ["T", "I", "S"],
    cells = [],
    score = 0,
    highScore = 0,
    isGameOver = false,
  } = options;

  const game = new Tetris(highScore);
  game.generatePlayfield();
  for (const [cellRow, cellColumn, name] of cells) {
    game.playfield[cellRow][cellColumn] = name;
  }
  game.nextQueue = [...queue];
  game.tetromino = {
    name: piece,
    matrix,
    row,
    column,
    ghostRow: row,
    ghostColumn: column,
  };
  game.calculateGhostPosition();
  game.score = score;
  game.isGameOver = isGameOver;
  return game;
}
