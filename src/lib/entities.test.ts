import { describe, expect, it } from "vitest";
import { decodeEntities } from "./entities";

describe("decodeEntities", () => {
  it("decodes the named and numeric entities a filing's text can keep", () => {
    expect(decodeEntities("December 3, 2026 &ndash; the Company&rsquo;s &ldquo;Board&rdquo;&nbsp;met")).toBe("December 3, 2026 – the Company’s “Board” met");
    expect(decodeEntities("&#8220;A&#x2019;s&#8221; &amp; B")).toBe("“A’s” & B");
  });

  it("decodes once, and leaves what it does not know or what is not an entity", () => {
    expect(decodeEntities("&amp;rsquo;")).toBe("&rsquo;");
    expect(decodeEntities("AT&T, R&D; &unknown; &#0; &#xD800;")).toBe("AT&T, R&D; &unknown; &#0; &#xD800;");
  });
});
