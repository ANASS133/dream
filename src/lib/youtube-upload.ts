export type YouTubeUploadInput = {
  accessToken: string;
  file: Blob;
  title: string;
  description?: string;
  categoryId?: string;
  privacy?: "private" | "unlisted" | "public";
  tags?: string[];
  notifySubscribers?: boolean;
  signal?: AbortSignal;
};

export type YouTubeUploadResult = { id: string; status?: { privacyStatus?: string }; snippet?: { title?: string } };

export async function uploadYouTubeVideo(input: YouTubeUploadInput, fetchImpl: typeof fetch = fetch): Promise<YouTubeUploadResult> {
  const contentType = input.file.type === "video/mp4" ? input.file.type : "video/mp4";
  const metadata = {
    snippet: { title: input.title, description: input.description ?? "", categoryId: input.categoryId ?? "17", tags: input.tags ?? [] },
    status: { privacyStatus: input.privacy ?? "private", selfDeclaredMadeForKids: false },
  };
  const params = new URLSearchParams({ uploadType: "resumable", part: "snippet,status", notifySubscribers: String(input.notifySubscribers === true) });
  const startResponse = await fetchImpl(`https://www.googleapis.com/upload/youtube/v3/videos?${params}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Length": String(input.file.size),
      "X-Upload-Content-Type": contentType,
    },
    body: JSON.stringify(metadata),
    signal: input.signal,
  });
  const uploadUrl = startResponse.headers.get("location");
  if (!startResponse.ok || !uploadUrl) throw new Error(`YouTube could not start the resumable upload (${startResponse.status}).`);

  const uploadResponse = await fetchImpl(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": contentType,
      "Content-Length": String(input.file.size),
      "Content-Range": `bytes 0-${Math.max(0, input.file.size - 1)}/${input.file.size}`,
    },
    body: input.file,
    signal: input.signal,
  });
  if (!uploadResponse.ok) throw new Error(`YouTube video upload failed (${uploadResponse.status}).`);
  return await uploadResponse.json() as YouTubeUploadResult;
}

export function uploadPrivateYouTubeVideo(input: YouTubeUploadInput, fetchImpl: typeof fetch = fetch) {
  return uploadYouTubeVideo({ ...input, privacy: "private" }, fetchImpl);
}
