import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { partnerStub } from "./stub/partnerStub.ts";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === "stub" ? [partnerStub("/partner-stub")] : []),
  ],
  test: {
    environment: "jsdom",
    pool: "vmThreads",
    setupFiles: ["./src/test/setup.ts"],
    include: ["*.test.ts", "src/**/*.test.{ts,tsx}"],
  },
}));
