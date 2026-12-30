import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 5174);
const BASE_PATH = process.env.BASE_PATH ?? "/";
const URL = `http://localhost:${PORT}${BASE_PATH}`;
const isCI = !!process.env.CI;

const useDev = process.env.E2E_TARGET === "dev";

// В CI dist/ уже собран задачей build и не пересобирается: тестируется ровно то,
// что затем будет опубликовано. Локально сборка делается перед тестами.
const serveDist = "node scripts/serve-dist.mjs";
const command = useDev
  ? `npm run dev:stub -- --port ${PORT} --strictPort`
  : isCI
    ? serveDist
    : `npm run build && ${serveDist}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command,
    url: URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
