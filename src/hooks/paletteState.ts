import type { UseQueryResult } from "@tanstack/react-query";
import { EmptyPaletteError, PartnerDataError } from "../api/palettes";
import type { Palette } from "../api/palettes";

export type PaletteState =
  | { kind: "loading" }
  | { kind: "offline" }
  | { kind: "empty" }
  | { kind: "error" }
  | { kind: "ready"; palette: Palette };

type QueryLike = Pick<
  UseQueryResult<Palette>,
  "data" | "error" | "isError" | "isFetching" | "fetchStatus"
>;

export function getPaletteState(query: QueryLike): PaletteState {
  if (!query.data && query.fetchStatus === "paused") {
    return { kind: "offline" };
  }
  if (query.isFetching && !query.data) {
    return { kind: "loading" };
  }
  if (query.isError && query.error instanceof EmptyPaletteError) {
    return { kind: "empty" };
  }
  if (query.isError && query.error instanceof PartnerDataError) {
    return { kind: "error" };
  }
  if (query.data) {
    return { kind: "ready", palette: query.data };
  }
  if (query.isError) return { kind: "error" };
  return { kind: "loading" };
}
