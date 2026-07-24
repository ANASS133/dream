import { getSurahSummaries } from "@/lib/quran-api";
import { detectQuranReference } from "@/lib/quran-detector";

const YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3";

type SearchResponse = {
  items?: Array<{
    id: {
      videoId?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

type VideosResponse = {
  items?: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      publishedAt: string;
      channelId: string;
      channelTitle: string;
      tags?: string[];
      thumbnails?: {
        default?: { url: string };
        medium?: { url: string };
        high?: { url: string };
      };
    };
    statistics?: {
      viewCount?: string;
      likeCount?: string;
      commentCount?: string;
    };
    contentDetails?: {
      duration?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

const allowedCountries = new Set([
  "US",
  "GB",
  "CA",
  "AU",
  "DE",
  "FR",
]);

export async function GET(request: Request) {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "YOUTUBE_API_KEY is missing." },
        { status: 500 },
      );
    }

    const url = new URL(request.url);

    const requestedCountry =
      url.searchParams.get("country")?.toUpperCase() ?? "US";

    const country = allowedCountries.has(requestedCountry)
      ? requestedCountry
      : "US";

    const requestedDays = Number(
      url.searchParams.get("days") ?? "7",
    );

    const days = Number.isFinite(requestedDays)
      ? Math.min(Math.max(requestedDays, 1), 30)
      : 7;

    const query =
      url.searchParams.get("q")?.trim() || "Quran recitation";

    const publishedAfter = new Date(
      Date.now() - days * 24 * 60 * 60 * 1000,
    ).toISOString();

    const searchParams = new URLSearchParams({
      key: apiKey,
      part: "snippet",
      type: "video",
      q: query,
      order: "viewCount",
      maxResults: "25",
      publishedAfter,
      regionCode: country,
      relevanceLanguage: "en",
      safeSearch: "strict",
    });

    const searchResponse = await fetch(
      `${YOUTUBE_API_URL}/search?${searchParams.toString()}`,
      {
        cache: "no-store",
      },
    );

    const searchResult =
      (await searchResponse.json()) as SearchResponse;

    if (!searchResponse.ok) {
      throw new Error(
        searchResult.error?.message ?? "YouTube search failed.",
      );
    }

    const videoIds = [
      ...new Set(
        (searchResult.items ?? [])
          .map((item) => item.id.videoId)
          .filter((videoId): videoId is string =>
            Boolean(videoId),
          ),
      ),
    ];

    if (videoIds.length === 0) {
      return Response.json({
        data: [],
        country,
        days,
        query,
      });
    }

    const videoParams = new URLSearchParams({
      key: apiKey,
      part: "snippet,statistics,contentDetails",
      id: videoIds.join(","),
    });

    const videosResponse = await fetch(
      `${YOUTUBE_API_URL}/videos?${videoParams.toString()}`,
      {
        cache: "no-store",
      },
    );

    const videosResult =
      (await videosResponse.json()) as VideosResponse;

    if (!videosResponse.ok) {
      throw new Error(
        videosResult.error?.message ??
          "Unable to load video statistics.",
      );
    }

    const surahs = await getSurahSummaries();
    const now = Date.now();

    const videos = (videosResult.items ?? [])
      .map((video) => {
        const viewCount = Number(
          video.statistics?.viewCount ?? 0,
        );

        const publishedAt = new Date(
          video.snippet.publishedAt,
        ).getTime();

        const ageInDays = Math.max(
          (now - publishedAt) / 86_400_000,
          1,
        );

        const tags = video.snippet.tags ?? [];

        const quranDetection = detectQuranReference(
          {
            title: video.snippet.title,
            description: video.snippet.description,
            tags,
          },
          surahs,
        );

        return {
          videoId: video.id,
          title: video.snippet.title,
          description: video.snippet.description,
          tags,
          quranDetection,
          channelId: video.snippet.channelId,
          channelTitle: video.snippet.channelTitle,
          publishedAt: video.snippet.publishedAt,
          duration: video.contentDetails?.duration ?? "",
          viewCount,
          likeCount: Number(
            video.statistics?.likeCount ?? 0,
          ),
          commentCount: Number(
            video.statistics?.commentCount ?? 0,
          ),
          viewsPerDay: Math.round(viewCount / ageInDays),
          thumbnailUrl:
            video.snippet.thumbnails?.high?.url ??
            video.snippet.thumbnails?.medium?.url ??
            video.snippet.thumbnails?.default?.url ??
            "",
          youtubeUrl: `https://www.youtube.com/watch?v=${video.id}`,
        };
      })
      .sort(
        (first, second) =>
          second.viewsPerDay - first.viewsPerDay,
      );

    return Response.json({
      data: videos,
      country,
      days,
      query,
      total: videos.length,
      collectedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Quran Trends error:", error);

    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load Quran trends.",
      },
      {
        status: 500,
      },
    );
  }
}
