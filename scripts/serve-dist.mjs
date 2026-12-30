// Раздаёт готовую сборку dist/ так же, как GitHub Pages: из подкаталога BASE_PATH,
// а на неизвестный путь отвечает содержимым 404.html со статусом 404.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const root = resolve("dist");
const base = process.env.BASE_PATH ?? "/";
const port = Number(process.env.E2E_PORT ?? 5174);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

async function findFile(pathname) {
  if (!pathname.startsWith(base)) return null;
  const relative = decodeURIComponent(pathname.slice(base.length));
  const file = join(root, relative || "index.html");
  if (!file.startsWith(root + sep)) return null;
  try {
    return (await stat(file)).isFile() ? file : null;
  } catch {
    return null;
  }
}

await stat(join(root, "404.html")); // без сборки сервер не запускается

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (`${pathname}/` === base) {
      res.writeHead(301, { Location: base }).end();
      return;
    }
    const found = await findFile(pathname);
    const file = found ?? join(root, "404.html");
    const body = await readFile(file);
    res.writeHead(found ? 200 : 404, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    });
    res.end(body);
  } catch {
    res.writeHead(400).end("Bad request");
  }
}).listen(port, () => {
  console.log(`dist: http://localhost:${port}${base}`);
});
