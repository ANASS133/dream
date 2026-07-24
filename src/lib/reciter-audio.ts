import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

import type { ReciterConfig } from "@/lib/reciters";
import { getReciterAudioUrl } from "@/lib/reciters";

export type TimingSegment = {
  ayahNumber: number;
  startTime: number;
  endTime: number;
};

export type AudioFileResult = {
  filePath: string;
  duration: number;
  cacheHit: boolean;
};

type AudioFileDependencies = {
  download: (url: string, destination: string) => Promise<void>;
  probeDuration: (filePath: string) => Promise<number>;
};

type EnsureAudioFileOptions = {
  cacheRoot: string;
  reciter: ReciterConfig;
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
};

export class ReciterAudioError extends Error {
  constructor(
    reciter: ReciterConfig,
    surahNumber: number,
    ayahNumber: number,
    cause: unknown,
  ) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    super(
      `Unable to obtain audio for reciter "${reciter.displayName}" (${reciter.id}), Surah ${surahNumber}, Ayah ${ayahNumber}: ${detail}`,
      { cause },
    );
    this.name = "ReciterAudioError";
  }
}

function assertPositiveInteger(value: number, label: string) {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${label} must be a positive integer.`);
  }
}

export function getAudioCachePath(
  cacheRoot: string,
  reciterId: string,
  surahNumber: number,
  ayahNumber: number,
) {
  assertPositiveInteger(surahNumber, "Surah number");
  assertPositiveInteger(ayahNumber, "Ayah number");

  if (!/^[a-z0-9-]+$/.test(reciterId)) {
    throw new Error("Invalid reciter cache key.");
  }

  return path.join(
    cacheRoot,
    reciterId,
    String(surahNumber),
    `${ayahNumber}.mp3`,
  );
}

export function buildTimingSegments(
  ayahs: Array<{ ayahNumber: number; duration: number }>,
) {
  let cursor = 0;

  return ayahs.map(({ ayahNumber, duration }) => {
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error(`Invalid duration for Ayah ${ayahNumber}.`);
    }

    const segment: TimingSegment = {
      ayahNumber,
      startTime: cursor,
      endTime: cursor + duration,
    };
    cursor = segment.endTime;
    return segment;
  });
}

async function validateAudioFile(
  filePath: string,
  probeDuration: (filePath: string) => Promise<number>,
) {
  if (!existsSync(filePath)) {
    throw new Error("Downloaded file does not exist.");
  }

  const fileStats = await stat(filePath);
  if (!fileStats.isFile() || fileStats.size <= 0) {
    throw new Error("Downloaded file is empty.");
  }

  const duration = await probeDuration(filePath);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("FFprobe returned an invalid duration.");
  }

  return duration;
}

export async function ensureReciterAudioFile(
  options: EnsureAudioFileOptions,
  dependencies: AudioFileDependencies,
): Promise<AudioFileResult> {
  const { cacheRoot, reciter, surahNumber, ayahNumber, globalAyahNumber } =
    options;
  const cachePath = getAudioCachePath(
    cacheRoot,
    reciter.id,
    surahNumber,
    ayahNumber,
  );

  try {
    if (existsSync(cachePath)) {
      try {
        const duration = await validateAudioFile(
          cachePath,
          dependencies.probeDuration,
        );
        return { filePath: cachePath, duration, cacheHit: true };
      } catch {
        await rm(cachePath, { force: true });
      }
    }

    await mkdir(path.dirname(cachePath), { recursive: true });
    const temporaryPath = `${cachePath}.${randomUUID()}.part`;

    try {
      const audioUrl = getReciterAudioUrl(reciter.id, globalAyahNumber);
      await dependencies.download(audioUrl, temporaryPath);
      const duration = await validateAudioFile(
        temporaryPath,
        dependencies.probeDuration,
      );
      await rename(temporaryPath, cachePath);
      return { filePath: cachePath, duration, cacheHit: false };
    } finally {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
    }
  } catch (error) {
    throw new ReciterAudioError(reciter, surahNumber, ayahNumber, error);
  }
}
