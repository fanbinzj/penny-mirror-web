import { describe, expect, it } from "vitest";
import { tallyVotes } from "./votes";

const poll = { symbol: "XAAA", price: 2.47, bulls: 819, bears: 385 };

describe("tallyVotes", () => {
  it("rounds the up share and gives the rest to down", () => {
    expect(tallyVotes(poll)).toEqual({ total: 1204, upPct: 68, downPct: 32 });
  });

  it("counts the reader's own pick", () => {
    expect(tallyVotes(poll, "up").total).toBe(1205);
    expect(tallyVotes(poll, "down")).toEqual({ total: 1205, upPct: 68, downPct: 32 });
  });

  it("splits evenly before anyone votes", () => {
    expect(tallyVotes({ ...poll, bulls: 0, bears: 0 })).toEqual({ total: 0, upPct: 50, downPct: 50 });
  });
});
