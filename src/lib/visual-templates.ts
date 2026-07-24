export const VISUAL_TEMPLATES = [
  { id: "minimal-black", name: "Minimal Black", accent: "#f8fafc", overlay: "#000000", opacity: 0.58, query: "dark minimal nature" },
  { id: "islamic-gold", name: "Islamic Gold", accent: "#f5c451", overlay: "#201404", opacity: 0.42, query: "islamic architecture gold" },
  { id: "cinematic-nature", name: "Cinematic Nature", accent: "#6ee7b7", overlay: "#03130e", opacity: 0.28, query: "cinematic nature" },
  { id: "ramadan-night", name: "Ramadan Night", accent: "#c4b5fd", overlay: "#08051b", opacity: 0.46, query: "ramadan night lantern" },
  { id: "mosque-interior", name: "Mosque Interior", accent: "#67e8f9", overlay: "#07151a", opacity: 0.34, query: "mosque interior" },
  { id: "soft-pastel", name: "Soft Pastel", accent: "#fbcfe8", overlay: "#302238", opacity: 0.2, query: "pastel sky sunrise" },
  { id: "calligraphy", name: "Calligraphy", accent: "#fde68a", overlay: "#120d08", opacity: 0.5, query: "arabic calligraphy texture" },
  { id: "documentary", name: "Documentary", accent: "#f1f5f9", overlay: "#111827", opacity: 0.32, query: "documentary landscape" },
] as const;

export type VisualTemplateId = (typeof VISUAL_TEMPLATES)[number]["id"];

export function getVisualTemplate(id: string | undefined) {
  return VISUAL_TEMPLATES.find((template) => template.id === id) ?? VISUAL_TEMPLATES[2];
}
