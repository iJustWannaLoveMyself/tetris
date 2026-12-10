import type { Plugin } from "vite";

interface Req {
  url?: string;
}
interface Res {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

type Hsl = [number, number, number];

const BASES: ReadonlyArray<[string, number]> = [
  ["Blue", 215],
  ["Red", 355],
  ["Green", 140],
  ["Orange", 30],
  ["Yellow", 50],
  ["Purple", 275],
  ["Pink", 330],
  ["Teal", 180],
  ["Brown", 25],
];

const SHADES: ReadonlyArray<[string, number, number]> = [
  ["Pale", 0.45, 0.85],
  ["Light", 0.6, 0.72],
  ["Soft", 0.4, 0.62],
  ["Bright", 0.9, 0.55],
  ["Vivid", 1, 0.48],
  ["Deep", 0.8, 0.36],
  ["Dark", 0.7, 0.26],
  ["Midnight", 0.6, 0.15],
];

function hslToHex([hue, s, l]: Hsl): string {
  const h = ((hue % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const part = (v: number) => Math.round((v + m) * 255);
  return rgb
    .map((v) => part(v).toString(16).padStart(2, "0"))
    .join("")
    .replace(/^/, "#");
}

interface CatalogColor {
  name: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
}

const CATALOG: CatalogColor[] = BASES.flatMap(([base, hue]) =>
  SHADES.map(([shade, s, l]) => {
    const hex = hslToHex([hue, s, l]);
    return {
      name: `${shade} ${base}`,
      hex,
      rgb: {
        r: parseInt(hex.slice(1, 3), 16),
        g: parseInt(hex.slice(3, 5), 16),
        b: parseInt(hex.slice(5, 7), 16),
      },
    };
  }),
).sort((a, b) => a.name.localeCompare(b.name));

export function partnerStub(prefix = "/partner-stub"): Plugin {
  const initial = {
    delayMs: Number(process.env.STUB_DELAY_MS ?? 0) || 0,
    status: Number(process.env.STUB_STATUS ?? 200) || 200,
  };
  const state = { ...initial };

  const sendJson = (res: Res, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.end(JSON.stringify(body));
  };

  async function handle(req: Req, res: Res) {
    const url = new URL(req.url ?? "/", "http://stub.local");
    const path = url.pathname.replace(/\/+$/, "");

    if (path === "/__control") {
      if (url.searchParams.has("reset")) {
        Object.assign(state, initial);
      } else {
        const delay = url.searchParams.get("delay");
        const status = url.searchParams.get("status");
        if (delay !== null) state.delayMs = Number(delay) || 0;
        if (status !== null) state.status = Number(status) || 200;
      }
      return sendJson(res, 200, state);
    }

    if (path !== "/v1/names") {
      return sendJson(res, 404, { message: "Not found" });
    }

    if (state.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, state.delayMs));
    }
    if (state.status !== 200) {
      return sendJson(res, state.status, { message: "Ошибка заглушки" });
    }

    const name = (url.searchParams.get("name") ?? "").trim().toLowerCase();
    if (!name) return sendJson(res, 400, { message: "Нужен параметр name" });

    const colors = CATALOG.filter((color) =>
      color.name.toLowerCase().includes(name),
    );
    return sendJson(res, 200, { colors });
  }

  const middleware = (req: Req, res: Res) => {
    void handle(req, res);
  };

  return {
    name: "partner-stub",
    configureServer(server) {
      server.middlewares.use(prefix, middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(prefix, middleware);
    },
  };
}
