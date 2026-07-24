import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  buildTimingSegments,
  ensureReciterAudioFile,
  getAudioCachePath,
  ReciterAudioError,
} from "@/lib/reciter-audio";
import {
  DEFAULT_RECITER_ID,
  getReciter,
  getReciterAudioUrl,
  RECITERS,
} from "@/lib/reciters";
import {
  fitCaptionLayout,
  MAX_TEXT_WIDTH,
  SAFE_HORIZONTAL_MARGIN,
} from "@/lib/caption-layout";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe("reciter selection", () => {
  it("selects Mishary Rashid Alafasy as the compatible default", () => {
    const reciter = getReciter();

    expect(reciter.id).toBe(DEFAULT_RECITER_ID);
    expect(reciter.displayName).toBe("Mishary Rashid Alafasy");
    expect(reciter.sourceIdentifier).toBe("ar.alafasy");
  });

  it("switches providers without reusing another reciter's URL", () => {
    const misharyUrl = getReciterAudioUrl("mishary-alafasy", 2346);
    const abdulBasitUrl = getReciterAudioUrl("abdul-basit", 2346);

    expect(misharyUrl).toContain("/ar.alafasy/2346.mp3");
    expect(abdulBasitUrl).toContain("/audio/64/ar.abdulsamad/2346.mp3");
    expect(abdulBasitUrl).not.toBe(misharyUrl);
  });

  it("provides every unique selectable Arabic reciter", () => {
    expect(RECITERS).toHaveLength(17);
    expect(new Set(RECITERS.map((reciter) => reciter.id)).size).toBe(17);
    expect(
      new Set(RECITERS.map((reciter) => reciter.sourceIdentifier)).size,
    ).toBe(17);

    expect(getReciterAudioUrl("abdurrahman-sudais", 2346)).toContain(
      "/audio/192/ar.abdurrahmaansudais/2346.mp3",
    );
    expect(getReciterAudioUrl("maher-muaiqly", 2346)).toContain(
      "/audio/128/ar.mahermuaiqly/2346.mp3",
    );
    expect(getReciterAudioUrl("mahmoud-husary", 2346)).toContain(
      "/audio/128/ar.husary/2346.mp3",
    );
    expect(getReciterAudioUrl("ibrahim-akhdar", 2346)).toContain(
      "/audio/32/ar.ibrahimakhbar/2346.mp3",
    );
    expect(getReciterAudioUrl("shahriar-parhizgar", 2346)).toContain(
      "/audio/48/ar.parhizgar/2346.mp3",
    );
    expect(getReciterAudioUrl("ayman-suwaid", 2346)).toContain(
      "/audio/64/ar.aymanswoaid/2346.mp3",
    );
  });
});

describe("Ayah timing", () => {
  it("generates a timing segment for one Ayah", () => {
    expect(
      buildTimingSegments([{ ayahNumber: 2, duration: 4.25 }]),
    ).toEqual([{ ayahNumber: 2, startTime: 0, endTime: 4.25 }]);
  });

  it("generates a cumulative timeline for a multi-Ayah range", () => {
    expect(
      buildTimingSegments([
        { ayahNumber: 2, duration: 4.25 },
        { ayahNumber: 3, duration: 2.5 },
        { ayahNumber: 4, duration: 3 },
      ]),
    ).toEqual([
      { ayahNumber: 2, startTime: 0, endTime: 4.25 },
      { ayahNumber: 3, startTime: 4.25, endTime: 6.75 },
      { ayahNumber: 4, startTime: 6.75, endTime: 9.75 },
    ]);
  });
});

describe("caption layout", () => {
  it("keeps captions inside the 85% safe width and shrinks long text", () => {
    const layout = fitCaptionLayout(
      "طه".repeat(180),
      "This is a deliberately long translation. ".repeat(20),
      80,
      true,
    );

    expect(layout.maxTextWidth).toBe(MAX_TEXT_WIDTH);
    expect(layout.horizontalMargin).toBe(SAFE_HORIZONTAL_MARGIN);
    expect(layout.arabicFontSize).toBeLessThan(80);
    expect(layout.fitsFrame).toBe(true);
  });
});

describe("reciter-aware audio cache", () => {
  it("avoids cache collisions when switching reciters", () => {
    const misharyPath = getAudioCachePath(
      "audio-cache",
      "mishary-alafasy",
      20,
      2,
    );
    const abdulBasitPath = getAudioCachePath(
      "audio-cache",
      "abdul-basit",
      20,
      2,
    );

    expect(misharyPath).not.toBe(abdulBasitPath);
    expect(misharyPath).toBe(
      path.join("audio-cache", "mishary-alafasy", "20", "2.mp3"),
    );
    expect(abdulBasitPath).toBe(
      path.join("audio-cache", "abdul-basit", "20", "2.mp3"),
    );
  });

  it("reports the reciter, Surah and Ayah when audio is missing", async () => {
    const cacheRoot = await mkdtemp(path.join(tmpdir(), "reciter-test-"));
    temporaryDirectories.push(cacheRoot);
    const reciter = getReciter("mishary-alafasy");

    await expect(
      ensureReciterAudioFile(
        {
          cacheRoot,
          reciter,
          surahNumber: 20,
          ayahNumber: 2,
          globalAyahNumber: 2346,
        },
        {
          download: async () => {
            throw new Error("HTTP 404 Not Found");
          },
          probeDuration: async () => 1,
        },
      ),
    ).rejects.toThrow(ReciterAudioError);

    await expect(
      ensureReciterAudioFile(
        {
          cacheRoot,
          reciter,
          surahNumber: 20,
          ayahNumber: 2,
          globalAyahNumber: 2346,
        },
        {
          download: async () => {
            throw new Error("HTTP 404 Not Found");
          },
          probeDuration: async () => 1,
        },
      ),
    ).rejects.toThrow(
      /Mishary Rashid Alafasy.*Surah 20, Ayah 2.*HTTP 404 Not Found/,
    );
  });
});
