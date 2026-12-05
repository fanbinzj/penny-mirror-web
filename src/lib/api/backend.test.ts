import { afterEach, describe, expect, it, vi } from "vitest";
import { MOVERS_DATES } from "@/test/api-v1-examples";
import { apiOrigin, getV1 } from "./backend";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("apiOrigin", () => {
  it("is null while PENNY_API_URL is unset, and drops a trailing slash", () => {
    vi.stubEnv("PENNY_API_URL", "");
    expect(apiOrigin()).toBeNull();
    vi.stubEnv("PENNY_API_URL", " http://localhost:8080/ ");
    expect(apiOrigin()).toBe("http://localhost:8080");
  });
});

describe("getV1", () => {
  const origin = "http://api.test:8080";

  it("reads a version 1 endpoint, leaving out parameters that are not given", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json(MOVERS_DATES));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getV1(origin, "/movers", { date: "2026-12-03", range: undefined })).resolves.toEqual(MOVERS_DATES);
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://api.test:8080/api/v1/movers?date=2026-12-03");
  });

  it("is null for a 404 and throws, with the API's explanation, for anything else", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "no such stock" }, { status: 404 })));
    await expect(getV1(origin, "/stocks/ZZZZ")).resolves.toBeNull();

    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "range must be 1d, 5d, 1m, 6m, 1y or all" }, { status: 400 })));
    await expect(getV1(origin, "/stocks/KRVX/chart", { range: "2d" })).rejects.toThrow(
      "The website API answered 400 for /api/v1/stocks/KRVX/chart: range must be 1d, 5d, 1m, 6m, 1y or all",
    );

    vi.stubGlobal("fetch", vi.fn(async () => new Response("Bad gateway", { status: 502 })));
    await expect(getV1(origin, "/movers")).rejects.toThrow("The website API answered 502 for /api/v1/movers");

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    await expect(getV1(origin, "/movers")).rejects.toThrow("The website API did not answer at http://api.test:8080/api/v1/movers");
  });
});
