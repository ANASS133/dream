export type GuessDifficulty = "Easy" | "Medium" | "Hard";
export type GuessClue = { id: string; label: string; value: string; duration: number };
export type GuessPlayerDraft = {
  id: string;
  channelId: "football";
  format: "guess-player";
  playerName: string;
  nationality: string;
  position: string;
  currentClub: string;
  previousClubs: string;
  achievement: string;
  difficulty: GuessDifficulty;
  clues: GuessClue[];
  revealImageDataUrl?: string;
  musicName?: string;
  subtitle: { font: "Arial" | "Impact" | "Georgia"; size: number; position: "top" | "center" | "bottom" };
  music: { volume: number; fadeIn: number; fadeOut: number };
  youtube?: { videoId: string; exportFingerprint: string; title: string; privacyStatus: "private" | "unlisted" | "public"; uploadedAt: string };
  updatedAt: string;
};

const clue = (label: string, value: string, duration = 2.8): GuessClue => ({ id: crypto.randomUUID(), label, value, duration });

export function createRonaldoGuessDraft(): GuessPlayerDraft {
  return {
    id: crypto.randomUUID(), channelId: "football", format: "guess-player",
    playerName: "Cristiano Ronaldo", nationality: "Portugal", position: "Forward", currentClub: "Al Nassr", previousClubs: "Sporting CP, Manchester United, Real Madrid, Juventus", achievement: "5× Ballon d'Or winner", difficulty: "Medium",
    clues: [clue("Nationality", "Portugal"), clue("Position", "Forward"), clue("Previous clubs", "Sporting CP · Manchester United · Real Madrid · Juventus", 3.4), clue("Achievement", "5× Ballon d'Or winner", 3.2)],
    subtitle: { font: "Impact", size: 62, position: "center" }, music: { volume: 35, fadeIn: 0.6, fadeOut: 1.2 }, updatedAt: new Date().toISOString(),
  };
}

export function guessDraftDuration(draft: GuessPlayerDraft) { return 2.8 + draft.clues.reduce((sum, item) => sum + item.duration, 0) + 2.1 + 4.5; }
export function hasValidGuessDraft(value: unknown): value is GuessPlayerDraft { const item = value as Partial<GuessPlayerDraft>; return Boolean(item && item.channelId === "football" && item.format === "guess-player" && item.playerName && Array.isArray(item.clues)); }
