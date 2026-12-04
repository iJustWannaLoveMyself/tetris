import { createContext, use } from "react";
import type { ReactNode } from "react";
import { useTetris } from "../hooks/useTetris";
import type { UseTetrisResult } from "../hooks/useTetris";

export const GameContext = createContext<UseTetrisResult | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const value = useTetris();
  return <GameContext value={value}>{children}</GameContext>;
}

export function useGame(): UseTetrisResult {
  const value = use(GameContext);
  if (value === null) throw new Error("Нет GameProvider выше в дереве");
  return value;
}
