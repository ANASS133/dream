import type { QuranAyah, SurahDetails } from "@/lib/quran-types";
import { getTranslation } from "@/lib/translations";

const QURAN_API_URL = "https://api.alquran.cloud/v1";

type ApiAyah = {
  number: number;
  numberInSurah: number;
  text: string;
};

type ApiSurah = {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  ayahs: ApiAyah[];
};

type QuranApiResponse = {
  code: number;
  status: string;
  data: ApiSurah;
};

type RouteProps = {
  params: Promise<{ number: string }>;
};

export async function GET(request: Request, { params }: RouteProps) {
  try {
    const { number } = await params;
    const surahNumber = Number(number);
    const translation = getTranslation(
      new URL(request.url).searchParams.get("translation"),
    );

    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      return Response.json({ error: "Invalid Surah number." }, { status: 400 });
    }

    const [arabicResponse, englishResponse] = await Promise.all([
      fetch(`${QURAN_API_URL}/surah/${surahNumber}/quran-uthmani`, {
        next: { revalidate: 86400 },
      }),
      fetch(`${QURAN_API_URL}/surah/${surahNumber}/${translation.editionIdentifier}`, {
        next: { revalidate: 86400 },
      }),
    ]);

    if (!arabicResponse.ok || !englishResponse.ok) {
      throw new Error("Unable to retrieve Surah editions.");
    }

    const arabicResult = (await arabicResponse.json()) as QuranApiResponse;
    const englishResult = (await englishResponse.json()) as QuranApiResponse;

    const ayahs: QuranAyah[] = arabicResult.data.ayahs.map((arabicAyah, index) => ({
      number: arabicAyah.number,
      numberInSurah: arabicAyah.numberInSurah,
      arabicText: arabicAyah.text,
      englishText: englishResult.data.ayahs[index]?.text ?? "",
    }));

    const surah: SurahDetails = {
      number: arabicResult.data.number,
      name: arabicResult.data.name,
      englishName: arabicResult.data.englishName,
      numberOfAyahs: arabicResult.data.numberOfAyahs,
      ayahs,
    };

    return Response.json({
      data: surah,
      translationLanguage: translation.id,
    });
  } catch (error) {
    console.error("Unable to load Surah:", error);

    return Response.json(
      { error: "Unable to load the selected Surah." },
      { status: 500 },
    );
  }
}
