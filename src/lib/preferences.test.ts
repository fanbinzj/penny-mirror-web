import { afterEach, describe, expect, it } from "vitest";
import { PREFERENCES_SCRIPT, readPreference, savePreference } from "./preferences";

function clearCookies() {
  for (const cookie of document.cookie.split("; ").filter(Boolean)) {
    document.cookie = `${cookie.split("=")[0]}=; Path=/; Max-Age=0`;
  }
}

afterEach(() => {
  clearCookies();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.updown;
});

describe("preferences", () => {
  it("applies a saved preference to <html> and remembers it in a cookie", () => {
    savePreference("theme", "light");
    savePreference("upDown", "red-up");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.dataset.updown).toBe("red-up");
    expect(document.cookie).toContain("yj-theme=light");
    expect(document.cookie).toContain("yj-updown=red-up");
  });

  it("falls back to the defaults for missing or unknown values", () => {
    expect(readPreference("theme")).toBe("dark");
    document.documentElement.dataset.theme = "neon";
    expect(readPreference("theme")).toBe("dark");
  });

  it("restores saved preferences with the inline head script, ignoring unknown values", () => {
    document.cookie = "yj-theme=gold; Path=/";
    document.cookie = "yj-updown=sideways; Path=/";
    new Function(PREFERENCES_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe("gold");
    expect(document.documentElement.dataset.updown).toBeUndefined();
  });
});
