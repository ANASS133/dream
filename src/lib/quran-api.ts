import type { SurahSummary } from "@/lib/quran-types";

const QURAN_API_URL = "https://api.alquran.cloud/v1";

type SurahsApiResponse = {
  code: number;
  status: string;
  data: SurahSummary[];
};

export async function getSurahSummaries(): Promise<SurahSummary[]> {
  const response = await fetch(`${QURAN_API_URL}/surah`, {
    next: {
      revalidate: 86400,
    },
  });

  if (!response.ok) {
    throw new Error(`Quran API error: ${response.status}`);
  }

  const result = (await response.json()) as SurahsApiResponse;

  if (!Array.isArray(result.data)) {
    throw new Error("Invalid Surah response.");
  }

  return result.data;
}
