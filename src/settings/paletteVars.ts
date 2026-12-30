import type { CSSProperties } from "react";
import type { Palette } from "../api/palettes";
import type { TetrominoName } from "../game/utilities";

export type PaletteVars = CSSProperties &
  Record<`--piece-${TetrominoName}`, string>;

export function paletteToCssVars(palette: Palette): PaletteVars {
  const [I, J, L, O, S, Z, T] = palette.colors.map((color) => color.hex);
  return {
    "--piece-I": I,
    "--piece-J": J,
    "--piece-L": L,
    "--piece-O": O,
    "--piece-S": S,
    "--piece-Z": Z,
    "--piece-T": T,
  };
}
