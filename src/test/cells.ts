import { expect } from "vitest";

export const cellStates = (cell: Element): string[] =>
  (cell.getAttribute("data-cell") ?? "").split(/\s+/).filter(Boolean);

export const hasState = (state: string) =>
  expect.stringMatching(new RegExp(`(^|\\s)${state}(\\s|$)`));
