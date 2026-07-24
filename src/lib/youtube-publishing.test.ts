import { describe, expect, it } from "vitest";
import { createRonaldoGuessDraft } from "./guess-player";
import { classifyYouTubeUploadError, DEFAULT_YOUTUBE_PUBLISHING, isDuplicateYouTubeUpload, recordYouTubeUpload, uploadProgressFor, validateYouTubePublishing } from "./youtube-publishing";

const mp4 = () => new Blob([new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0, 0, 0, 0])], { type: "video/mp4" });

describe("Guess Player YouTube publishing", () => {
  it("defaults every publishing form to private", () => { expect(DEFAULT_YOUTUBE_PUBLISHING.privacy).toBe("private"); });
  it("requires an exported MP4", async () => { await expect(validateYouTubePublishing({ exportedMp4: null, connected: true, uploadEnabled: true, title: "Video" })).resolves.toContain("Export"); });
  it("requires a connected channel", async () => { await expect(validateYouTubePublishing({ exportedMp4: mp4(), connected: false, uploadEnabled: true, title: "Video" })).resolves.toContain("Connect"); });
  it("requires upload permission", async () => { await expect(validateYouTubePublishing({ exportedMp4: mp4(), connected: true, uploadEnabled: false, title: "Video" })).resolves.toContain("permission"); });
  it("updates progress for uploading, processing, and completion", () => { expect(uploadProgressFor("uploading", 50)).toBe(40); expect(uploadProgressFor("processing")).toBe(90); expect(uploadProgressFor("completed")).toBe(100); });
  it("detects duplicate export uploads", () => { expect(isDuplicateYouTubeUpload("video-1", "hash-1", "hash-1")).toBe(true); expect(isDuplicateYouTubeUpload("video-1", "hash-1", "hash-2")).toBe(false); });
  it("stores a successful YouTube video ID in the project", () => { const result = recordYouTubeUpload(createRonaldoGuessDraft(), { videoId: "yt-123", exportFingerprint: "hash", title: "Ronaldo quiz", privacyStatus: "private", uploadedAt: "2026-01-01" }); expect(result.youtube.videoId).toBe("yt-123"); });
  it("classifies quota, authorization, network, and cancellation errors", () => { expect(classifyYouTubeUploadError("quotaExceeded").status).toBe(429); expect(classifyYouTubeUploadError("authorization expired").status).toBe(401); expect(classifyYouTubeUploadError("network failed").status).toBe(503); expect(classifyYouTubeUploadError("anything", true).status).toBe(499); });
});
