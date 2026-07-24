const YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3";

export async function GET() {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return Response.json(
      {
        apiReady: false,
        channelConnected: false,
        error: "YOUTUBE_API_KEY is missing.",
      },
      { status: 500 },
    );
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      part: "snippet",
      chart: "mostPopular",
      regionCode: "US",
      maxResults: "1",
    });

    const response = await fetch(
      `${YOUTUBE_API_URL}/videos?${params.toString()}`,
      { cache: "no-store" },
    );

    const result = await response.json();

    if (!response.ok) {
      return Response.json(
        {
          apiReady: false,
          channelConnected: false,
          error:
            result.error?.message ??
            "YouTube API request failed.",
        },
        { status: response.status },
      );
    }

    return Response.json({
      apiReady: true,
      channelConnected: false,
      message: "YouTube Data API key is working.",
    });
  } catch (error) {
    console.error("YouTube API status error:", error);

    return Response.json(
      {
        apiReady: false,
        channelConnected: false,
        error: "Unable to contact YouTube.",
      },
      { status: 500 },
    );
  }
}
