import { describe, expect, it } from "vitest";

import { getNextStudio, getStudioForPath, STUDIOS } from "./studios";

describe("studio registry", () => {
  it("keeps studio ids, homes, and route prefixes unique", () => {
    expect(new Set(STUDIOS.map((studio) => studio.id)).size).toBe(STUDIOS.length);
    expect(new Set(STUDIOS.map((studio) => studio.homeHref)).size).toBe(STUDIOS.length);
    expect(new Set(STUDIOS.map((studio) => studio.routePrefix)).size).toBe(STUDIOS.length);
  });

  it("cycles through the registry and wraps to the first studio", () => {
    STUDIOS.forEach((studio, index) => {
      expect(getNextStudio(studio.id).id).toBe(STUDIOS[(index + 1) % STUDIOS.length].id);
    });
  });

  it("resolves nested routes to their owning studio", () => {
    expect(getStudioForPath("/quran/create")?.id).toBe("quran");
    expect(getStudioForPath("/football/matches")?.id).toBe("football");
  });
});
