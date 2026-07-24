export type SurahSummary = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
};

export type QuranAyah = {
  number: number;
  numberInSurah: number;
  arabicText: string;
  englishText: string;
};

export type SurahDetails = {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  ayahs: QuranAyah[];
};
