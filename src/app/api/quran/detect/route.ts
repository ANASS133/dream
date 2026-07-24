import { getSurahSummaries } from "@/lib/quran-api";
import {
  detectQuranReference,
  detectFromAudio,
  mergeQuranDetections,
} from "@/lib/quran-detector";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const text = url.searchParams.get("text")?.trim();
    const transcription = url.searchParams.get("transcription")?.trim();

    if (!text && !transcription) {
      return Response.json(
        {
          error: 'Add a "text" or "transcription" query parameter.',
        },
        {
          status: 400,
        },
      );
    }

    const surahs = await getSurahSummaries();

    let metadataDetection = null;
    if (text) {
      metadataDetection = detectQuranReference(
        {
          title: text,
        },
        surahs,
      );
    } else {
      // Default empty metadata detection if no text
      metadataDetection = {
        detected: false,
        surahNumber: null,
        surahName: null,
        ayahFrom: null,
        ayahTo: null,
        confidence: 0,
        matchedBy: "none" as const,
        evidence: null,
        needsReview: true,
      };
    }

    let audioDetection = null;
    if (transcription) {
      audioDetection = detectFromAudio(
        {
          transcription,
        },
        surahs,
      );
    }

    const mergedDetection = mergeQuranDetections(
      metadataDetection,
      audioDetection,
    );

    return Response.json({
      input: { text, transcription },
      data: mergedDetection,
      metadataDetection,
      audioDetection,
    });
  } catch (error) {
    console.error("Quran detection error:", error);

    return Response.json(
      {
        error: "Unable to detect Quran reference.",
      },
      {
        status: 500,
      },
    );
  }
}

