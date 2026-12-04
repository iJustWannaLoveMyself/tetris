import { TETROMINO_NAMES } from "../game/utilities";

export const PALETTE_SIZE = TETROMINO_NAMES.length;

export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 30;
export const PALETTE_REFRESH_MS = 60_000;

export interface PaletteColor {
  hex: string;
  name: string;
}

export interface Palette {
  colors: PaletteColor[];
}

export class PartnerDataError extends Error {}

export class EmptyPaletteError extends PartnerDataError {
  constructor() {
    super("Ничего не найдено");
  }
}

export class UnexpectedFormatError extends PartnerDataError {
  constructor(details: string) {
    super(`Неожиданный формат ответа партнёра: ${details}`);
  }
}

export function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function isValidQuery(value: string): boolean {
  return (
    value.length >= MIN_QUERY_LENGTH &&
    value.length <= MAX_QUERY_LENGTH &&
    value === normalizeQuery(value)
  );
}

export function getApiUrl(): string {
  const url = import.meta.env.VITE_API_URL;
  if (!url) throw new Error("Не задан адрес API: переменная VITE_API_URL");
  return url.replace(/\/+$/, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toColor(item: unknown): PaletteColor {
  if (!isRecord(item)) {
    throw new UnexpectedFormatError("цвет не является объектом");
  }
  const { hex, name } = item;
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new UnexpectedFormatError("некорректный hex");
  }
  if (typeof name !== "string" || name.length === 0) {
    throw new UnexpectedFormatError("некорректное название цвета");
  }
  return { hex, name };
}

function pickEvenly<T>(items: T[], count: number): T[] {
  return Array.from(
    { length: count },
    (_, i) => items[Math.floor((i * items.length) / count)],
  );
}

export function parsePalette(data: unknown): Palette {
  if (!isRecord(data) || !Array.isArray(data.colors)) {
    throw new UnexpectedFormatError("нет списка colors");
  }
  const colors = data.colors.map(toColor);
  if (colors.length < PALETTE_SIZE) throw new EmptyPaletteError();
  return { colors: pickEvenly(colors, PALETTE_SIZE) };
}

export async function loadPalette(
  query: string,
  signal: AbortSignal,
): Promise<Palette> {
  const params = new URLSearchParams({ name: query });
  const res = await fetch(`${getApiUrl()}/v1/names/?${params}`, { signal });

  if (res.status === 400 || res.status === 404 || res.status === 410) {
    throw new EmptyPaletteError();
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new UnexpectedFormatError("ответ не JSON");
  }
  return parsePalette(data);
}
