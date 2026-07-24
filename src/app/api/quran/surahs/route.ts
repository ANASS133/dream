import { getSurahSummaries } from "@/lib/quran-api";

export async function GET() {
  try {
    const surahs = await getSurahSummaries();

    return Response.json({
      data: surahs,
    });
  } catch (error) {
    console.error("Unable to load Surahs:", error);

    return Response.json(
      {
        error: "Unable to load Surahs.",
      },
      {
        status: 500,
      },
    );
  }
}
