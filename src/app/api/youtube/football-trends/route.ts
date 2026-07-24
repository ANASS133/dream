const YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3";
const ALLOWED_COUNTRIES = new Set(["US", "GB", "CA", "AU", "DE", "FR", "ES", "IT", "BR"]);

type SearchResponse = {
  items?: Array<{ id: { videoId?: string } }>;
  error?: { message?: string };
};

type VideosResponse = {
  items?: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      publishedAt: string;
      channelTitle: string;
      liveBroadcastContent?: string;
      thumbnails?: Record<string, { url: string }>;
    };
    statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
    contentDetails?: { duration?: string };
  }>;
  error?: { message?: string };
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) return Response.json({ error: "YOUTUBE_API_KEY is missing." }, { status: 500 });

    const url = new URL(request.url);
    const requestedCountry = url.searchParams.get("country")?.toUpperCase() ?? "GB";
    const country = ALLOWED_COUNTRIES.has(requestedCountry) ? requestedCountry : "GB";
    const requestedDays = Number(url.searchParams.get("days") ?? "7");
    const days = Number.isFinite(requestedDays) ? Math.min(Math.max(requestedDays, 1), 30) : 7;
    const query = url.searchParams.get("q")?.trim() || "football highlights";
    const publishedAfter = new Date(Date.now() - days * 86_400_000).toISOString();

    const searchParams = new URLSearchParams({
      key: apiKey,
      part: "snippet",
      type: "video",
      videoCategoryId: "17",
      q: query,
      order: "viewCount",
      maxResults: "24",
      publishedAfter,
      regionCode: country,
      relevanceLanguage: "en",
      safeSearch: "moderate",
      videoEmbeddable: "true",
    });
    const searchResponse = await fetch(`${YOUTUBE_API_URL}/search?${searchParams}`, { cache: "no-store" });
    const searchResult = (await searchResponse.json()) as SearchResponse;
    if (!searchResponse.ok) throw new Error(searchResult.error?.message ?? "YouTube football search failed.");

    const videoIds = [...new Set((searchResult.items ?? []).map((item) => item.id.videoId).filter((id): id is string => Boolean(id)))];
    if (!videoIds.length) return Response.json({ data: [], country, days, query, total: 0 });

    const videoParams = new URLSearchParams({ key: apiKey, part: "snippet,statistics,contentDetails", id: videoIds.join(",") });
    const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?${videoParams}`, { cache: "no-store" });
    const videoResult = (await videoResponse.json()) as VideosResponse;
    if (!videoResponse.ok) throw new Error(videoResult.error?.message ?? "Unable to load football video statistics.");

    const now = Date.now();
    const videos = (videoResult.items ?? []).map((video) => {
      const viewCount = Number(video.statistics?.viewCount ?? 0);
      const ageInDays = Math.max((now - new Date(video.snippet.publishedAt).getTime()) / 86_400_000, 0.25);
      const thumbnails = video.snippet.thumbnails ?? {};
      return {
        videoId: video.id,
        title: video.snippet.title,
        description: video.snippet.description,
        channelTitle: video.snippet.channelTitle,
        publishedAt: video.snippet.publishedAt,
        duration: video.contentDetails?.duration ?? "",
        isLive: video.snippet.liveBroadcastContent === "live",
        viewCount,
        likeCount: Number(video.statistics?.likeCount ?? 0),
        commentCount: Number(video.statistics?.commentCount ?? 0),
        viewsPerDay: Math.round(viewCount / ageInDays),
        thumbnailUrl: thumbnails.maxres?.url ?? thumbnails.high?.url ?? thumbnails.medium?.url ?? thumbnails.default?.url ?? "",
        youtubeUrl: `https://www.youtube.com/watch?v=${video.id}`,
      };
    }).sort((a, b) => b.viewsPerDay - a.viewsPerDay);

    return Response.json({ data: videos, country, days, query, total: videos.length, collectedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Football trends error:", error);
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load football trends." }, { status: 500 });
  }
}
