const PEXELS_API_URL =
  "https://api.pexels.com/v1/videos/search";

type PexelsVideoFile = {
  id: number;
  quality: string;
  file_type: string;
  width: number;
  height: number;
  link: string;
};

type PexelsVideo = {
  id: number;
  width: number;
  height: number;
  duration: number;
  image: string;
  url: string;
  user: {
    id: number;
    name: string;
    url: string;
  };
  video_files: PexelsVideoFile[];
};

type PexelsResponse = {
  page: number;
  per_page: number;
  total_results: number;
  videos: PexelsVideo[];
};

const FALLBACK_VIDEOS = [
  {
    id: 101,
    duration: 20,
    width: 1080,
    height: 1920,
    previewImage:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600",
    videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
    pexelsUrl: "https://pexels.com",
    photographerName: "Ocean Stock",
    photographerUrl: "https://pexels.com",
  },
  {
    id: 102,
    duration: 15,
    width: 1080,
    height: 1920,
    previewImage:
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?w=600",
    videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
    pexelsUrl: "https://pexels.com",
    photographerName: "Islamic Arch",
    photographerUrl: "https://pexels.com",
  },
  {
    id: 103,
    duration: 18,
    width: 1080,
    height: 1920,
    previewImage:
      "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=600",
    videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
    pexelsUrl: "https://pexels.com",
    photographerName: "Ocean Views",
    photographerUrl: "https://pexels.com",
  },
  {
    id: 104,
    duration: 25,
    width: 1080,
    height: 1920,
    previewImage:
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600",
    videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
    pexelsUrl: "https://pexels.com",
    photographerName: "Night Sky",
    photographerUrl: "https://pexels.com",
  },
];

export function chooseBestPortraitFile(files: PexelsVideoFile[]) {
  const portraitFiles = files
    .filter(
      (file) =>
        file.file_type === "video/mp4" &&
        file.height > file.width &&
        file.width > 0 &&
        file.height > 0,
    )
    .sort((first, second) => {
      const targetWidth = 1080;
      const targetHeight = 1920;
      const firstNeedsUpscaling =
        first.width < targetWidth || first.height < targetHeight;
      const secondNeedsUpscaling =
        second.width < targetWidth || second.height < targetHeight;

      // A native-size source is much sharper than enlarging a smaller file,
      // even when the smaller dimensions happen to be numerically "closer".
      if (firstNeedsUpscaling !== secondNeedsUpscaling) {
        return firstNeedsUpscaling ? 1 : -1;
      }

      if (firstNeedsUpscaling && secondNeedsUpscaling) {
        return second.width * second.height - first.width * first.height;
      }

      const firstDistance =
        Math.abs(first.width - targetWidth) +
        Math.abs(first.height - targetHeight);
      const secondDistance =
        Math.abs(second.width - targetWidth) +
        Math.abs(second.height - targetHeight);

      return firstDistance - secondDistance;
    });

  return portraitFiles[0] ?? null;
}

export async function GET(request: Request) {
  try {
    const apiKey = process.env.PEXELS_API_KEY;
    const url = new URL(request.url);

    const query =
      url.searchParams.get("q")?.trim() || "peaceful nature";

    const requestedPage = Number(
      url.searchParams.get("page") ?? "1",
    );

    const page =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    if (!apiKey || apiKey.includes("YOUR_PEXELS_KEY")) {
      return Response.json({
        data: FALLBACK_VIDEOS,
        query,
        page,
        total: FALLBACK_VIDEOS.length,
        isFallback: true,
        message: "Using curated background samples. Set PEXELS_API_KEY for live search.",
      });
    }

    const params = new URLSearchParams({
      query,
      orientation: "portrait",
      size: "large",
      locale: "en-US",
      per_page: "12",
      page: String(page),
    });

    const response = await fetch(
      `${PEXELS_API_URL}?${params.toString()}`,
      {
        headers: {
          Authorization: apiKey,
        },
        next: {
          revalidate: 3600,
        },
      },
    );

    const result = (await response.json()) as
      | PexelsResponse
      | {
          error?: string;
        };

    if (!response.ok || !("videos" in result)) {
      return Response.json({
        data: FALLBACK_VIDEOS,
        query,
        page,
        total: FALLBACK_VIDEOS.length,
        isFallback: true,
        message: "Pexels API Key unauthorized or error. Returning curated sample backgrounds.",
      });
    }

    const videos = result.videos
      .map((video) => {
        const selectedFile = chooseBestPortraitFile(
          video.video_files,
        );

        if (!selectedFile) {
          return null;
        }

        return {
          id: video.id,
          duration: video.duration,
          width: selectedFile.width,
          height: selectedFile.height,
          previewImage: video.image,
          videoUrl: selectedFile.link,
          pexelsUrl: video.url,
          photographerName: video.user.name,
          photographerUrl: video.user.url,
        };
      })
      .filter(
        (
          video,
        ): video is NonNullable<typeof video> =>
          video !== null,
      );

    return Response.json({
      data: videos.length > 0 ? videos : FALLBACK_VIDEOS,
      query,
      page,
      total: videos.length > 0 ? result.total_results : FALLBACK_VIDEOS.length,
    });
  } catch (error) {
    console.error("Pexels backgrounds error:", error);

    return Response.json(
      {
        data: FALLBACK_VIDEOS,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load backgrounds.",
        isFallback: true,
      },
      {
        status: 200,
      },
    );
  }
}
