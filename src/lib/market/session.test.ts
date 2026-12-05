import { describe, expect, it } from "vitest";
import { etDateOf, etWallClock, formatEtClock, formatEtIso, formatEtTime, marketPhase } from "./session";

// Instants are given in UTC; New York is UTC-5 in winter (EST) and UTC-4 in summer (EDT).
const at = (iso: string) => new Date(iso);

describe("marketPhase", () => {
  it("follows the regular weekday sessions in winter", () => {
    expect(marketPhase(at("2026-12-01T08:59:00Z"))).toBe("closed"); // 03:59 ET
    expect(marketPhase(at("2026-12-01T09:00:00Z"))).toBe("pre"); // 04:00
    expect(marketPhase(at("2026-12-01T14:29:00Z"))).toBe("pre"); // 09:29
    expect(marketPhase(at("2026-12-01T14:30:00Z"))).toBe("regular"); // 09:30
    expect(marketPhase(at("2026-12-01T20:59:00Z"))).toBe("regular"); // 15:59
    expect(marketPhase(at("2026-12-01T21:00:00Z"))).toBe("post"); // 16:00
    expect(marketPhase(at("2026-12-02T00:59:00Z"))).toBe("post"); // 19:59
    expect(marketPhase(at("2026-12-02T01:00:00Z"))).toBe("closed"); // 20:00
  });

  it("uses daylight saving time in summer", () => {
    expect(marketPhase(at("2026-07-01T13:30:00Z"))).toBe("regular"); // 09:30 EDT
    expect(marketPhase(at("2026-07-01T13:29:00Z"))).toBe("pre");
  });

  it("switches with the DST change on 2026-03-08", () => {
    expect(marketPhase(at("2026-03-06T14:30:00Z"))).toBe("regular"); // Fri 09:30 EST
    expect(marketPhase(at("2026-03-09T13:30:00Z"))).toBe("regular"); // Mon 09:30 EDT
    expect(marketPhase(at("2026-03-09T14:30:00Z"))).toBe("regular"); // Mon 10:30 EDT
    expect(marketPhase(at("2026-03-09T07:59:00Z"))).toBe("closed"); // Mon 03:59 EDT
    expect(marketPhase(at("2026-03-09T08:00:00Z"))).toBe("pre"); // Mon 04:00 EDT
  });

  it("is closed on weekends and NYSE holidays", () => {
    expect(marketPhase(at("2026-12-05T15:00:00Z"))).toBe("closed"); // Saturday
    expect(marketPhase(at("2026-12-06T15:00:00Z"))).toBe("closed"); // Sunday
    expect(marketPhase(at("2026-11-26T15:00:00Z"))).toBe("closed"); // Thanksgiving
    expect(marketPhase(at("2026-07-03T15:00:00Z"))).toBe("closed"); // Independence Day observed
  });

  it("closes early on early-close days", () => {
    // Day after Thanksgiving 2026: core session to 13:00 ET, late trading to 17:00 ET.
    expect(marketPhase(at("2026-11-27T17:59:00Z"))).toBe("regular"); // 12:59
    expect(marketPhase(at("2026-11-27T18:00:00Z"))).toBe("post"); // 13:00
    expect(marketPhase(at("2026-11-27T21:59:00Z"))).toBe("post"); // 16:59
    expect(marketPhase(at("2026-11-27T22:00:00Z"))).toBe("closed"); // 17:00
  });
});

describe("etWallClock / formatEtClock", () => {
  it("reads the New York date across midnight UTC", () => {
    // 2026-12-01 03:30 UTC is still Monday 22:30 in New York.
    expect(etWallClock(at("2026-12-01T03:30:00Z"))).toEqual({ date: "2026-11-30", weekday: 1, minutes: 22 * 60 + 30 });
  });

  it("formats a 24-hour clock with leading zeros", () => {
    expect(formatEtClock(at("2026-12-01T05:05:00Z"))).toBe("00:05");
    expect(formatEtClock(at("2026-12-01T15:42:00Z"))).toBe("10:42");
  });
});

describe("formatEtIso", () => {
  it("writes an instant as New York time with its offset, as the API does", () => {
    expect(formatEtIso(at("2026-12-03T14:31:05Z"))).toBe("2026-12-03T09:31:05-05:00");
    expect(formatEtIso(at("2026-07-01T13:30:00Z"))).toBe("2026-07-01T09:30:00-04:00");
    expect(formatEtIso(at("2026-12-04T04:30:00Z"))).toBe("2026-12-03T23:30:00-05:00");
  });
});

describe("formatEtTime and etDateOf", () => {
  it("read the API's instants on the New York clock", () => {
    expect(formatEtTime("2026-12-03T09:31:05-05:00")).toBe("09:31");
    expect(formatEtTime("2026-12-03T09:31:05-05:00", true)).toBe("09:31:05");
    expect(formatEtTime("2026-12-03T14:31:05Z")).toBe("09:31");
    expect(etDateOf("2026-12-03T23:30:00-05:00")).toBe("2026-12-03");
    expect(etDateOf(at("2026-12-04T04:30:00Z"))).toBe("2026-12-03");
  });
});
