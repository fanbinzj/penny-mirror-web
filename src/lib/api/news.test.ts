import { afterEach, describe, expect, it, vi } from "vitest";
import { NEWS_DETAIL } from "@/test/api-v1-examples";
import { getNewsDetail, NEWS_ID_PATTERN } from "./news";

// Outside Next.js there is no cache to configure.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** A stand-in for the website API that knows one news item; returns the paths asked for. */
function stubApi(): string[] {
  const asked: string[] = [];
  vi.stubEnv("PENNY_API_URL", "http://api.test:8080");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const path = new URL(String(input)).pathname;
      asked.push(path);
      return path === `/api/v1/news/${NEWS_DETAIL.id}` ? Response.json(NEWS_DETAIL) : Response.json({ error: "not found" }, { status: 404 });
    }),
  );
  return asked;
}

describe("getNewsDetail", () => {
  it("reads an item's detail from the API, for the page's language", async () => {
    const asked = stubApi();
    expect(await getNewsDetail("zh", NEWS_DETAIL.id)).toMatchObject({ id: NEWS_DETAIL.id, filingItems: [{ number: "1.01", title: "签订重大协议" }, {}, {}] });
    expect(asked).toEqual(["/api/v1/news/sec-0001193125-26-123456"]);
    expect(await getNewsDetail("zh", "dj-00000000")).toBeNull();
  });

  it("reads the sample data's without the API", async () => {
    vi.stubEnv("PENNY_API_URL", "");
    const detail = await getNewsDetail("zh", "KRVX-n0");
    expect(detail?.filingItems?.map((item) => item.number)).toEqual(["1.01", "7.01", "9.01"]);
    expect(detail?.excerpt).toMatchObject({ language: "zh", truncated: false });
    expect(await getNewsDetail("zh", "KRVX-n99")).toBeNull();
  });

  it("asks only for ids shaped like news ids", () => {
    expect(["sec-0001193125-26-123456", "dj-1ff6d02e", "KRVX-n0", "BRK.B-board"].every((id) => NEWS_ID_PATTERN.test(id))).toBe(true);
    expect(["", "../movers", "a/b", "-x", "dj 1"].some((id) => NEWS_ID_PATTERN.test(id))).toBe(false);
  });
});
