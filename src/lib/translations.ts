export const TRANSLATIONS = [
  { id: "en", displayName: "English", editionIdentifier: "en.sahih" },
  { id: "fr", displayName: "French", editionIdentifier: "fr.hamidullah" },
  { id: "es", displayName: "Spanish", editionIdentifier: "es.cortes" },
] as const;

export type TranslationLanguage = (typeof TRANSLATIONS)[number]["id"];

export function isTranslationLanguage(
  value: string,
): value is TranslationLanguage {
  return TRANSLATIONS.some((translation) => translation.id === value);
}

export function getTranslation(language?: string | null) {
  return (
    TRANSLATIONS.find((translation) => translation.id === language) ??
    TRANSLATIONS[0]
  );
}
