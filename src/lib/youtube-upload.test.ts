import { describe, expect, it, vi } from "vitest";

import { uploadPrivateYouTubeVideo } from "./youtube-upload";

describe("YouTube resumable uploads", () => {
  it("starts videos.insert as private and uploads the MP4 to the resumable URL", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: { Location: "https://upload.test/session" } }))
      .mockResolvedValueOnce(Response.json({ id: "video-123", status: { privacyStatus: "private" } }, { status: 201 }));
    const file = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "video/mp4" });

    const result = await uploadPrivateYouTubeVideo({ accessToken: "access", file, title: "Test match reel" }, fetchMock);
    expect(result.id).toBe("video-123");
    const [startUrl, startRequest] = fetchMock.mock.calls[0];
    const parsedStartUrl = new URL(String(startUrl));
    expect(parsedStartUrl.pathname).toBe("/upload/youtube/v3/videos");
    expect(parsedStartUrl.searchParams.get("uploadType")).toBe("resumable");
    expect(parsedStartUrl.searchParams.get("part")).toBe("snippet,status");
    expect(parsedStartUrl.searchParams.get("notifySubscribers")).toBe("false");
    expect(JSON.parse(String(startRequest?.body))).toMatchObject({ status: { privacyStatus: "private" } });
    expect(fetchMock.mock.calls[1][0]).toBe("https://upload.test/session");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT", headers: expect.objectContaining({ "Content-Type": "video/mp4", "Content-Range": "bytes 0-3/4" }) });
  });
});
