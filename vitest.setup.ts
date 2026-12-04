import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only cleans up on its own when test globals are enabled.
afterEach(() => {
  cleanup();
  // Votes and the watchlist live in localStorage; every test starts without them.
  window.localStorage.clear();
});
