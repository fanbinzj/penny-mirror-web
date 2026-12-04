import { describe, expect, it } from "vitest";
import { layoutPanels } from "./movers-layout";

const summary = (phase: Parameters<typeof layoutPanels>[0]) =>
  layoutPanels(phase).map((p) => `${p.session}:${p.status}${p.focus ? "*" : ""}@${p.order}`);

describe("layoutPanels", () => {
  it("emphasises the running session, with finished ones before it and upcoming ones after", () => {
    expect(summary("pre")).toEqual(["pre:live*@0", "regular:upcoming@1", "post:upcoming@1"]);
    expect(summary("regular")).toEqual(["pre:done@-1", "regular:live*@0", "post:upcoming@1"]);
    expect(summary("post")).toEqual(["pre:done@-1", "regular:done@-1", "post:live*@0"]);
  });

  it("emphasises the after-hours final board while the market is closed", () => {
    expect(summary("closed")).toEqual(["pre:done@-1", "regular:done@-1", "post:done*@0"]);
  });
});
