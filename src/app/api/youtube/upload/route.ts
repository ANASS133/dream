import { cookies } from "next/headers";

import { decryptSession, encryptSession, refreshYouTubeSession, secureCookie, YOUTUBE_SESSION_COOKIE } from "@/lib/youtube-oauth";
import { hasUploadScope } from "@/lib/youtube-oauth-core";
import { uploadYouTubeVideo } from "@/lib/youtube-upload";
import { classifyYouTubeUploadError } from "@/lib/youtube-publishing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const encrypted = cookieStore.get(YOUTUBE_SESSION_COOKIE)?.value;
    const storedSession = encrypted ? decryptSession(encrypted) : null;
    if (!storedSession) return Response.json({ error: "Connect your YouTube channel first." }, { status: 401 });
    if (!hasUploadScope(storedSession.grantedScopes)) return Response.json({ error: "Reconnect YouTube to enable uploads." }, { status: 403 });

    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const privacy = String(form.get("privacy") ?? "private");
    const tags = String(form.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 30);
    const notifySubscribers = String(form.get("notifySubscribers") ?? "false") === "true";
    if (!(file instanceof File) || file.type !== "video/mp4" || file.size <= 0) return Response.json({ error: "A valid MP4 file is required." }, { status: 400 });
    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (signature.length < 12 || String.fromCharCode(...signature.slice(4, 8)) !== "ftyp") return Response.json({ error: "The uploaded file is not a valid MP4." }, { status: 400 });
    if (!title || title.length > 100) return Response.json({ error: "A title between 1 and 100 characters is required." }, { status: 400 });
    if (privacy !== "private" && privacy !== "unlisted" && privacy !== "public") return Response.json({ error: "Invalid YouTube privacy status." }, { status: 400 });

    const session = await refreshYouTubeSession(storedSession);
    if (session.accessToken !== storedSession.accessToken) cookieStore.set(YOUTUBE_SESSION_COOKIE, encryptSession(session), { ...secureCookie, maxAge: 60 * 60 * 24 * 30 });
    const video = await uploadYouTubeVideo({ accessToken: session.accessToken, file, title, description, privacy, tags, notifySubscribers, signal: request.signal });
    return Response.json({ success: true, videoId: video.id, title, youtubeUrl: `https://studio.youtube.com/video/${video.id}/edit`, privacyStatus: video.status?.privacyStatus ?? privacy });
  } catch (error) {
    console.error("YouTube upload error:", error);
    const message = error instanceof Error ? error.message : "Unable to upload video.";
    const classified = classifyYouTubeUploadError(message, request.signal.aborted);
    return Response.json({ error: classified.error }, { status: classified.status });
  }
}
