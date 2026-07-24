import { describe, expect, it } from "vitest";
import { createTopThreeSample, rankingCountdown, recalculateRanks, reorderRankingItem, resizeRanking } from "./football-ranking";

describe("Top 3 / Top 5 ranking projects", () => {
  it("creates exactly three items for Top 3", () => { expect(createTopThreeSample().items).toHaveLength(3); });
  it("creates exactly five items for Top 5", () => { expect(resizeRanking(createTopThreeSample(), 5).items).toHaveLength(5); });
  it("renders the correct descending countdown order", () => { expect(rankingCountdown(createTopThreeSample())).toEqual([3, 2, 1]); expect(rankingCountdown(resizeRanking(createTopThreeSample(), 5))).toEqual([5, 4, 3, 2, 1]); });
  it("reordering recalculates ranks while moving player data", () => { const source = createTopThreeSample(); const firstName = source.items[0].name; const moved = reorderRankingItem(source, 0, 1); expect(moved.items[1].name).toBe(firstName); expect(moved.items.map((item) => item.rank)).toEqual([3, 2, 1]); });
  it("Top 3 to Top 5 preserves existing data", () => { const source = createTopThreeSample(); const expanded = resizeRanking(source, 5); expect(expanded.items.slice(-3).map((item) => item.name)).toEqual(source.items.map((item) => item.name)); });
  it("Top 5 to Top 3 safely retains the three highest ranked items", () => { const expanded = resizeRanking(createTopThreeSample(), 5); const expected = expanded.items.slice(-3).map((item) => item.name); expect(resizeRanking(expanded, 3).items.map((item) => item.name)).toEqual(expected); });
  it("draft JSON restores subtitle and music settings", () => { const source = recalculateRanks({ ...createTopThreeSample(), subtitle: { font: "Georgia", size: 72, position: "top" }, music: { volume: 48, fadeIn: 1, fadeOut: 2, name: "anthem.mp3" } }); const restored = JSON.parse(JSON.stringify(source)); expect(restored.channelId).toBe("football"); expect(restored.format).toBe("ranking"); expect(restored.subtitle).toEqual(source.subtitle); expect(restored.music).toEqual(source.music); });
});
