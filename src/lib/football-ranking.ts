import type { YouTubePrivacy } from "./youtube-publishing";

export type RankingSize = 3 | 5;
export type RankingTemplate = "clean-sports" | "stadium-night" | "breaking-news";
export type RankingItem = { id: string; rank: number; name: string; club: string; country: string; position: string; statistic: string; explanation: string; subtitle: string; voiceOver: string; duration: number };
export type RankingDraft = {
  id: string; channelId: "football"; format: "ranking"; rankingSize: RankingSize;
  title: string; hook: string; introduction: string; finalQuestion: string; language: string;
  template: RankingTemplate; defaultItemDuration: number; animations: boolean; progressIndicator: boolean;
  items: RankingItem[];
  subtitle: { font: "Arial" | "Impact" | "Georgia"; size: number; position: "top" | "center" | "bottom" };
  music: { volume: number; fadeIn: number; fadeOut: number; name?: string };
  youtube?: { videoId: string; exportFingerprint: string; title: string; privacyStatus: YouTubePrivacy; uploadedAt: string };
  updatedAt: string;
};

const item = (rank: number, name: string, club: string, statistic: string): RankingItem => ({ id: crypto.randomUUID(), rank, name, club, country: "", position: "", statistic, explanation: statistic, subtitle: `${name} — ${statistic}`, voiceOver: "", duration: 4 });

export function createTopThreeSample(): RankingDraft {
  return { id: crypto.randomUUID(), channelId: "football", format: "ranking", rankingSize: 3, title: "Top 3 Young Football Talents", hook: "The future of football is already here", introduction: "Three young stars changing the game", finalQuestion: "Who should be number one?", language: "English", template: "stadium-night", defaultItemDuration: 4, animations: true, progressIndicator: true,
    items: [item(3, "Endrick", "Real Madrid", "Elite young forward"), item(2, "Warren Zaïre-Emery", "Paris Saint-Germain", "Complete young midfielder"), item(1, "Lamine Yamal", "Barcelona", "Record-breaking winger")],
    subtitle: { font: "Impact", size: 62, position: "bottom" }, music: { volume: 35, fadeIn: .6, fadeOut: 1.2 }, updatedAt: new Date().toISOString() };
}

function blankItem(rank: number): RankingItem { return item(rank, `Player ${rank}`, "Club", "Main statistic"); }
export function resizeRanking(draft: RankingDraft, size: RankingSize) {
  if (size === draft.rankingSize) return draft;
  if (size === 5) {
    const additions = [blankItem(5), blankItem(4)];
    return recalculateRanks({ ...draft, rankingSize: 5, items: [...additions, ...draft.items] });
  }
  return recalculateRanks({ ...draft, rankingSize: 3, items: draft.items.slice(-3) });
}
export function recalculateRanks(draft: RankingDraft) { const length = draft.rankingSize; return { ...draft, items: draft.items.slice(0, length).map((entry, index) => ({ ...entry, rank: length - index })) }; }
export function reorderRankingItem(draft: RankingDraft, index: number, direction: -1 | 1) { const next = index + direction; if (next < 0 || next >= draft.items.length) return draft; const items = [...draft.items]; [items[index], items[next]] = [items[next], items[index]]; return recalculateRanks({ ...draft, items }); }
export function duplicateRankingItem(draft: RankingDraft, index: number) { const items = [...draft.items]; const source = items[index]; if (!source) return draft; items.splice(index + 1, 0, { ...source, id: crypto.randomUUID(), name: `${source.name} copy` }); const normalized = items.slice(0, draft.rankingSize); return recalculateRanks({ ...draft, items: normalized }); }
export function rankingCountdown(draft: RankingDraft) { return draft.items.map((entry) => entry.rank); }
export function rankingDuration(draft: RankingDraft) { return 2.8 + (draft.introduction.trim() ? 2.8 : 0) + draft.items.reduce((sum, entry) => sum + entry.duration, 0) + 3 + 3.5; }
export function isRankingDraft(value: unknown): value is RankingDraft { const draft = value as Partial<RankingDraft>; return Boolean(draft && draft.channelId === "football" && draft.format === "ranking" && (draft.rankingSize === 3 || draft.rankingSize === 5) && Array.isArray(draft.items) && draft.items.length === draft.rankingSize); }
