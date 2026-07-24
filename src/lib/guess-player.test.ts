import { describe, expect, it } from "vitest";
import { createRonaldoGuessDraft, guessDraftDuration, hasValidGuessDraft } from "./guess-player";

describe("Guess the Player MVP", () => {
  it("ships a complete Cristiano Ronaldo sample owned by Football Studio", () => {
    const draft = createRonaldoGuessDraft();
    expect(draft.channelId).toBe("football");
    expect(draft.format).toBe("guess-player");
    expect(draft.playerName).toBe("Cristiano Ronaldo");
    expect(draft.currentClub).toBe("Al Nassr");
    expect(draft.clues.map((clue) => clue.value)).toContain("Portugal");
    expect(hasValidGuessDraft(draft)).toBe(true);
  });
  it("calculates hook, clues, countdown, and reveal duration", () => {
    const draft = createRonaldoGuessDraft();
    expect(guessDraftDuration(draft)).toBeCloseTo(2.8 + draft.clues.reduce((sum, clue) => sum + clue.duration, 0) + 2.1 + 4.5);
  });
  it("rejects drafts from another channel", () => {
    expect(hasValidGuessDraft({ ...createRonaldoGuessDraft(), channelId: "quran" })).toBe(false);
  });
});
