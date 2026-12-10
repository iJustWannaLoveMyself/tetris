import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, vi } from "vitest";

const unmockedFetch = vi.fn((input: RequestInfo | URL) =>
  Promise.reject(new TypeError(`fetch не замокан: ${String(input)}`)),
);

beforeEach(() => {
  unmockedFetch.mockClear();
  vi.stubEnv("VITE_API_URL", "https://partner.test");
  vi.stubGlobal("fetch", unmockedFetch);
});

afterEach(() => {
  cleanup();
  const leaked = unmockedFetch.mock.calls.map(([input]) => String(input));
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");

  expect(leaked, "тест обратился к fetch без мока").toEqual([]);
});
