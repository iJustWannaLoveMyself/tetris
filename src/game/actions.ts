export type GameAction =
    | { type: "moveLeft" }
    | { type: "moveRight" }
    | { type: "moveDown" }
    | { type: "rotate" }
    | { type: "hardDrop" }
    | { type: "tick" }
    | { type: "restart" };

export const KEY_TO_ACTION: Readonly<Partial<Record<string, GameAction>>> = {
  ArrowLeft: { type: "moveLeft" },
  ArrowRight: { type: "moveRight" },
  ArrowDown: { type: "moveDown" },
  ArrowUp: { type: "rotate" },
  " ": { type: "hardDrop" },
};