import { vi } from "vitest";

const hexByte = (i: number) => i.toString(16).padStart(2, "0");

export function catalogBody(prefix: string, count = 7) {
  return {
    colors: Array.from({ length: count }, (_, i) => ({
      name: `${prefix}-${i + 1}`,
      hex: `#${hexByte(i)}${hexByte(i)}ff`,
    })),
  };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function queryOf(input: RequestInfo | URL): string {
  return new URL(String(input)).searchParams.get("name") ?? "";
}

export function stubPartner() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
    jsonResponse(catalogBody(queryOf(input))),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
