// GitHub Pages отдаёт 404.html на любой неизвестный путь: так работают прямые ссылки SPA.
import { copyFileSync } from "node:fs";

copyFileSync("dist/index.html", "dist/404.html");
