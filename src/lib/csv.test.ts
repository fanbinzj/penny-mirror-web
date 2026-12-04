import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes only what needs quoting", () => {
    expect(toCsv([["代码", "新闻"], ["KRVX", 'Kravix says "hello", again'], ["ZNTQ", null]])).toBe(
      '代码,新闻\r\nKRVX,"Kravix says ""hello"", again"\r\nZNTQ,',
    );
  });

  it("keeps numbers as numbers but defuses text that looks like a formula", () => {
    expect(toCsv([[-1, 57.3, "=HYPERLINK()", "-ish"]])).toBe("-1,57.3,'=HYPERLINK(),'-ish");
  });
});
