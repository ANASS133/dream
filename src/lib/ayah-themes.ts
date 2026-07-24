export const AYAH_THEMES = [
  { id: "jannah", label: "Jannah", keywords: ["paradise", "garden", "gardens", "river", "rivers"], queries: ["garden river paradise", "lush garden waterfall"] },
  { id: "creation", label: "Creation", keywords: ["created", "creation", "heavens", "earth", "mountain", "sky"], queries: ["majestic mountains sky", "stars universe nature"] },
  { id: "mercy", label: "Mercy", keywords: ["mercy", "merciful", "forgive", "forgiveness", "compassion"], queries: ["gentle rain sunrise", "warm sunrise clouds"] },
  { id: "warning", label: "Warning", keywords: ["punishment", "fire", "hell", "warning", "wrath", "doom"], queries: ["dark storm clouds", "dramatic lightning landscape"] },
  { id: "patience", label: "Patience", keywords: ["patient", "patience", "persevere", "steadfast", "endure"], queries: ["slow ocean waves", "peaceful desert dusk"] },
] as const;

export function analyzeAyahTheme(text: string) {
  const normalized = text.toLowerCase();
  const scored = AYAH_THEMES.map((theme) => ({
    ...theme,
    score: theme.keywords.reduce((score, word) => score + (normalized.includes(word) ? 1 : 0), 0),
  })).sort((a, b) => b.score - a.score);
  const match = scored[0];
  return match.score > 0
    ? { id: match.id, label: match.label, queries: [...match.queries], confidence: Math.min(95, 55 + match.score * 15) }
    : { id: "reflection", label: "Peaceful reflection", queries: ["peaceful nature", "calm clouds sunset"], confidence: 40 };
}
