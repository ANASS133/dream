export type YouTubePrivacy = "private" | "unlisted" | "public";
export type YouTubePublishingFields = { title: string; description: string; privacy: YouTubePrivacy; tags: string; notifySubscribers: boolean };
export type YouTubeUploadState = "idle" | "preparing" | "uploading" | "processing" | "completed" | "failed" | "cancelled";

export const DEFAULT_YOUTUBE_PUBLISHING: YouTubePublishingFields = { title: "", description: "", privacy: "private", tags: "football, guess the player", notifySubscribers: false };

export async function isValidMp4Blob(blob: Blob | null) {
  if (!blob || blob.type !== "video/mp4" || blob.size < 12) return false;
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  return String.fromCharCode(...header.slice(4, 8)) === "ftyp";
}

export async function validateYouTubePublishing(input: { exportedMp4: Blob | null; connected: boolean; uploadEnabled: boolean; title: string }) {
  if (!input.connected) return "Connect your YouTube channel before uploading.";
  if (!input.uploadEnabled) return "Reconnect YouTube to grant upload permission.";
  if (!input.exportedMp4) return "Export the MP4 before uploading to YouTube.";
  if (!(await isValidMp4Blob(input.exportedMp4))) return "The exported file is not a valid MP4.";
  if (!input.title.trim()) return "Video title is required.";
  return null;
}

export function uploadProgressFor(state: YouTubeUploadState, transferredPercent = 0) {
  if (state === "preparing") return 5;
  if (state === "uploading") return Math.min(70, 10 + Math.round(transferredPercent * 0.6));
  if (state === "processing") return 90;
  if (state === "completed") return 100;
  return 0;
}

export function isDuplicateYouTubeUpload(videoId: string | undefined, exportFingerprint: string | undefined, currentFingerprint: string) {
  return Boolean(videoId && exportFingerprint === currentFingerprint);
}

export function recordYouTubeUpload<T extends object>(draft: T, result: { videoId: string; exportFingerprint: string; title: string; privacyStatus: YouTubePrivacy; uploadedAt?: string }) {
  return { ...draft, youtube: { ...result, uploadedAt: result.uploadedAt ?? new Date().toISOString() } };
}

export function classifyYouTubeUploadError(message: string, aborted = false) {
  const lower = message.toLowerCase();
  if (aborted || lower.includes("abort")) return { status: 499, error: "Upload cancelled." };
  if (lower.includes("quota")) return { status: 429, error: "YouTube quota exceeded. Try again after the quota resets." };
  if (lower.includes("refresh") || lower.includes("authorization") || lower.includes("401")) return { status: 401, error: "Google authorization expired. Reconnect YouTube and try again." };
  if (lower.includes("fetch") || lower.includes("network") || /\b50[0-9]\b/.test(lower)) return { status: 503, error: "Network interruption while uploading to YouTube. Please retry." };
  return { status: 500, error: message };
}

export async function fingerprintExport(blob: Blob) {
  const header = await blob.slice(0, Math.min(blob.size, 64 * 1024)).arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", header);
  return `${blob.size}-${Array.from(new Uint8Array(hash)).map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}
