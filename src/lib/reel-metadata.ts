export type PublishingKitInput = { surahName: string; fromAyah: number; toAyah: number; reciterName: string; translationLanguage: string; theme?: string };

export function createPublishingKit(input: PublishingKitInput) {
  const range = input.fromAyah === input.toAyah ? `${input.fromAyah}` : `${input.fromAyah}–${input.toAyah}`;
  const reference = `Surah ${input.surahName} ${range}`;
  const hashtags = ["#Quran", "#QuranRecitation", "#Islam", `#Surah${input.surahName.replace(/\W/g, "")}`, "#Shorts"];
  return {
    title: `${reference} | Beautiful Quran Recitation`,
    description: `${reference}\n\nRecitation: ${input.reciterName}\nTranslation: ${input.translationLanguage}\n\nListen, reflect, and share this reminder.\n\n${hashtags.join(" ")}`,
    hashtags,
    pinnedComment: `Which Ayah touched your heart most? Share your reflection respectfully. 🤍\n\n${reference}`,
    reference,
    reciterCredit: input.reciterName,
    translationCredit: `${input.translationLanguage} translation`,
  };
}
