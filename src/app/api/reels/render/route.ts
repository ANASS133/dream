import { spawn } from "node:child_process";
import { createWriteStream, existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import ffmpegPath from "ffmpeg-static";

import {
  buildTimingSegments,
  ensureReciterAudioFile,
  type AudioFileResult,
} from "@/lib/reciter-audio";
import {
  DEFAULT_RECITER_ID,
  getReciter,
} from "@/lib/reciters";
import {
  buildCoverFilters,
  fitCaptionLayout,
  type TextPosition,
} from "@/lib/caption-layout";
import {
  buildAssSubtitles as buildSafeAssSubtitles,
  escapeAssText as escapeSafeAssText,
  formatAssTime as formatSafeAssTime,
} from "@/lib/ass-subtitles";
import { getSurahSummaries } from "@/lib/quran-api";
import {
  getTranslation,
  isTranslationLanguage,
} from "@/lib/translations";
import { getVisualTemplate } from "@/lib/visual-templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RenderAyah = {
  numberInSurah: number;
  globalAyahNumber?: number;
  arabicText: string;
  englishText: string;
  audioUrl?: string;
};

type RenderRequest = {
  backgroundUrl: string;
  surahNumber?: number;
  surahAyahCount?: number;
  surahName?: string;
  reciterId?: string;
  renderMode?: "preview" | "export";
  arabicFontSize?: number;
  showTranslation?: boolean;
  translationLanguage?: string;
  textPosition?: TextPosition;
  templateId?: string;
  textShadow?: boolean;
  overlayOpacity?: number;
  accentColor?: string;
  ayahs: RenderAyah[];
};

type TimedAyah = RenderAyah & {
  duration: number;
  start: number;
  end: number;
};

type OutputProbe = {
  duration: number;
  hasAudio: boolean;
  hasVideo: boolean;
  width: number;
  height: number;
};

function getFfmpegBinaryPath() {
  const localBinary = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "node_modules",
    "ffmpeg-static",
    process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg",
  );

  if (existsSync(localBinary)) return localBinary;
  return (typeof ffmpegPath === "string" ? ffmpegPath : null) || "ffmpeg";
}

function getFfprobeBinaryPath() {
  const localBinary = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "node_modules",
    "ffprobe-static",
    "bin",
    process.platform,
    process.arch,
    process.platform === "win32" ? "ffprobe.exe" : "ffprobe",
  );

  return existsSync(localBinary) ? localBinary : "ffprobe";
}

async function downloadFile(url: string, destination: string) {
  const sourceHost = new URL(url).hostname;
  let lastError: unknown;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "video/mp4,audio/mpeg,audio/*,*/*;q=0.8",
          Referer: "https://www.pexels.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(120_000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      if (!response.body) {
        throw new Error("The response did not contain a file body.");
      }

      await pipeline(
        Readable.fromWeb(
          response.body as Parameters<typeof Readable.fromWeb>[0],
        ),
        createWriteStream(destination),
      );

      const fileStats = await stat(destination);
      if (!fileStats.isFile() || fileStats.size <= 0) {
        throw new Error("The downloaded file is empty.");
      }

      return;
    } catch (error) {
      lastError = error;
      await rm(destination, { force: true }).catch(() => undefined);

      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 400));
      }
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(
    `Download from ${sourceHost} failed after 3 attempts: ${detail}`,
    { cause: lastError },
  );
}

function runFFmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    console.log("FFmpeg command:", args.join(" "));
    const child = spawn(getFfmpegBinaryPath(), args, { windowsHide: true });
    let errorOutput = "";

    child.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      errorOutput += text;
      console.log(text);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(errorOutput || `FFmpeg exited with code ${code}`));
    });
  });
}

function probeDuration(audioPath: string) {
  return new Promise<number>((resolve, reject) => {
    const child = spawn(
      getFfprobeBinaryPath(),
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        audioPath,
      ],
      { windowsHide: true },
    );
    let output = "";
    let errorOutput = "";

    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      errorOutput += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const duration = Number.parseFloat(output.trim());
      if (code !== 0 || !Number.isFinite(duration) || duration <= 0) {
        reject(new Error(errorOutput || `Could not probe ${audioPath}`));
        return;
      }
      resolve(duration);
    });
  });
}

function probeOutputMedia(mediaPath: string) {
  return new Promise<OutputProbe>((resolve, reject) => {
    const child = spawn(
      getFfprobeBinaryPath(),
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=codec_type,width,height",
        "-of",
        "json",
        mediaPath,
      ],
      { windowsHide: true },
    );
    let output = "";
    let errorOutput = "";

    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      errorOutput += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(errorOutput || "FFprobe could not read the output."));
        return;
      }

      try {
        const result = JSON.parse(output) as {
          format?: { duration?: string };
          streams?: Array<{ codec_type?: string; width?: number; height?: number }>;
        };
        const duration = Number(result.format?.duration ?? 0);
        const videoStream = result.streams?.find((stream) => stream.codec_type === "video");
        resolve({
          duration,
          hasAudio: result.streams?.some((stream) => stream.codec_type === "audio") ?? false,
          hasVideo: result.streams?.some((stream) => stream.codec_type === "video") ?? false,
          width: videoStream?.width ?? 0,
          height: videoStream?.height ?? 0,
        });
      } catch (error) {
        reject(new Error("FFprobe returned invalid output metadata.", { cause: error }));
      }
    });
  });
}

function escapeFilterPath(filePath: string) {
  return filePath
    .replace(/\\/g, "/")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'");
}

function concatFileEntry(filePath: string) {
  return `file '${filePath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

function resolveGlobalAyahNumber(ayah: RenderAyah) {
  if (
    Number.isInteger(ayah.globalAyahNumber) &&
    (ayah.globalAyahNumber ?? 0) > 0
  ) {
    return ayah.globalAyahNumber!;
  }

  // Backward compatibility for old requests that supplied the default
  // reciter URL instead of a global Ayah number.
  if (ayah.audioUrl) {
    const match = new URL(ayah.audioUrl).pathname.match(/\/(\d+)\.mp3$/);
    if (match) return Number(match[1]);
  }

  throw new Error(
    `Global Quran Ayah number is missing for Ayah ${ayah.numberInSurah}.`,
  );
}

export async function POST(request: Request) {
  let workingDirectory: string | null = null;

  try {
    const body = (await request.json()) as RenderRequest;
    const renderMode = body.renderMode === "preview" ? "preview" : "export";
    const showTranslation = body.showTranslation !== false;
    const translation = getTranslation(
      isTranslationLanguage(body.translationLanguage ?? "")
        ? body.translationLanguage
        : "en",
    );
    const textPosition: TextPosition =
      body.textPosition === "top" || body.textPosition === "bottom"
        ? body.textPosition
        : "center";
    const requestedArabicFontSize = Number.isFinite(body.arabicFontSize)
      ? Number(body.arabicFontSize)
      : 60;
    const template = getVisualTemplate(body.templateId);
    const overlayOpacity = Number.isFinite(body.overlayOpacity)
      ? Math.min(0.8, Math.max(0, Number(body.overlayOpacity)))
      : template.opacity;

    if (!body.backgroundUrl) {
      return Response.json({ error: "Background video is required." }, { status: 400 });
    }
    if (!Array.isArray(body.ayahs) || body.ayahs.length === 0) {
      return Response.json({ error: "At least one Ayah is required." }, { status: 400 });
    }

    const invalidAyah = body.ayahs.find(
      (ayah) =>
        !ayah.arabicText?.trim() ||
        (showTranslation && !ayah.englishText?.trim()) ||
        !Number.isInteger(ayah.numberInSurah),
    );
    if (invalidAyah) {
      return Response.json(
        { error: "One or more Ayahs have invalid text or audio." },
        { status: 400 },
      );
    }

    if (!Number.isInteger(body.surahNumber) || (body.surahNumber ?? 0) < 1) {
      return Response.json(
        { error: "A valid Surah number is required." },
        { status: 400 },
      );
    }

    let reciter;
    try {
      reciter = getReciter(body.reciterId ?? DEFAULT_RECITER_ID);
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "Invalid reciter." },
        { status: 400 },
      );
    }

    const orderedAyahs = [...body.ayahs].sort(
      (first, second) => first.numberInSurah - second.numberInSurah,
    );
    const hasInvalidRange = orderedAyahs.some((ayah, index) => {
      const previous = orderedAyahs[index - 1];
      return (
        ayah.numberInSurah < 1 ||
        (body.surahAyahCount !== undefined &&
          ayah.numberInSurah > body.surahAyahCount) ||
        (previous !== undefined &&
          ayah.numberInSurah !== previous.numberInSurah + 1)
      );
    });

    if (hasInvalidRange) {
      return Response.json(
        { error: "The selected Ayahs do not form a valid Quran range." },
        { status: 400 },
      );
    }

    const authoritativeSurah = (await getSurahSummaries()).find(
      (surah) => surah.number === body.surahNumber,
    );
    if (!authoritativeSurah) {
      return Response.json(
        { error: "The selected Surah does not exist." },
        { status: 400 },
      );
    }
    const surahName = authoritativeSurah.englishName;
    if (body.surahAyahCount !== undefined && body.surahAyahCount !== authoritativeSurah.numberOfAyahs) {
      return Response.json({ error: "Surah metadata does not match the selected Surah." }, { status: 400 });
    }

    const captionLayouts = orderedAyahs.map((ayah) =>
      fitCaptionLayout(
        ayah.arabicText,
        ayah.englishText,
        requestedArabicFontSize,
        showTranslation,
      ),
    );
    const overflowingAyahIndex = captionLayouts.findIndex(
      (layout) => !layout.fitsFrame,
    );
    if (overflowingAyahIndex >= 0) {
      return Response.json(
        {
          error: `Ayah ${orderedAyahs[overflowingAyahIndex].numberInSurah} cannot fit safely inside the video frame.`,
        },
        { status: 400 },
      );
    }

    console.log("Received Ayahs:", {
      reciterId: reciter.id,
      renderMode,
      ayahs: orderedAyahs.map((ayah) => ayah.numberInSurah),
    });

    workingDirectory = await mkdtemp(path.join(tmpdir(), "quran-reel-"));
    const backgroundPath = path.join(workingDirectory, "background.mp4");
    const combinedAudioPath = path.join(workingDirectory, "combined-audio.wav");
    const concatListPath = path.join(workingDirectory, "audio-list.txt");
    const subtitlePath = path.join(workingDirectory, "ayah-timeline.ass");
    const outputPath = path.join(workingDirectory, "quran-reel.mp4");

    try {
      await downloadFile(body.backgroundUrl, backgroundPath);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Unable to download the selected background video: ${detail}`, {
        cause: error,
      });
    }

    const cacheRoot = path.join(
      /* turbopackIgnore: true */ process.cwd(),
      "audio-cache",
    );
    const audioFiles: AudioFileResult[] = [];

    for (const ayah of orderedAyahs) {
      const audioFile = await ensureReciterAudioFile(
        {
          cacheRoot,
          reciter,
          surahNumber: body.surahNumber!,
          ayahNumber: ayah.numberInSurah,
          globalAyahNumber: resolveGlobalAyahNumber(ayah),
        },
        { download: downloadFile, probeDuration },
      );
      audioFiles.push(audioFile);
    }

    const timingSegments = buildTimingSegments(
      orderedAyahs.map((ayah, index) => ({
        ayahNumber: ayah.numberInSurah,
        duration: audioFiles[index].duration,
      })),
    );
    const timedAyahs: TimedAyah[] = orderedAyahs.map((ayah, index) => ({
      ...ayah,
      duration: audioFiles[index].duration,
      start: timingSegments[index].startTime,
      end: timingSegments[index].endTime,
    }));
    const timelineCursor = timingSegments.at(-1)!.endTime;

    timedAyahs.forEach((ayah, index) => {
      console.log("Ayah timeline:", {
        reciterId: reciter.id,
        ayahNumber: ayah.numberInSurah,
        audioDurationSeconds: ayah.duration.toFixed(3),
        subtitleStart: formatSafeAssTime(ayah.start),
        subtitleEnd: formatSafeAssTime(ayah.end),
        cacheHit: audioFiles[index].cacheHit,
      });
    });

    await writeFile(
      concatListPath,
      audioFiles.map((audio) => concatFileEntry(audio.filePath)).join("\n"),
      "utf8",
    );
    const assContent = buildSafeAssSubtitles(
      timedAyahs,
      captionLayouts,
      surahName,
      showTranslation,
      textPosition,
      { textShadow: body.textShadow !== false, accentColor: body.accentColor ?? template.accent },
    );
    await writeFile(subtitlePath, assContent, "utf8");

    await runFFmpeg([
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatListPath,
      "-vn",
      "-c:a",
      "pcm_s16le",
      combinedAudioPath,
    ]);

    const outputWidth = renderMode === "preview" ? 540 : 1080;
    const outputHeight = renderMode === "preview" ? 960 : 1920;
    // Preview uses a smaller frame and faster encoding, but must preserve the
    // complete Ayah timeline so every selected Ayah can be reviewed.
    const outputDuration = timelineCursor;
    const filters = [
      ...buildCoverFilters(outputWidth, outputHeight),
      "format=yuv420p",
      `drawbox=x=0:y=0:w=iw:h=ih:color=${template.overlay}@${overlayOpacity}:t=fill`,
      `ass='${escapeFilterPath(subtitlePath)}'${
        process.platform === "win32"
          ? `:fontsdir='${escapeFilterPath(path.join(/* turbopackIgnore: true */ process.cwd(), "public", "fonts"))}'`
          : ""
      }`,
    ].filter((filter): filter is string => Boolean(filter)).join(",");

    await runFFmpeg([
      "-y",
      "-stream_loop",
      "-1",
      "-i",
      backgroundPath,
      "-i",
      combinedAudioPath,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-vf",
      filters,
      "-c:v",
      "libx264",
      "-preset",
      renderMode === "preview" ? "medium" : "slow",
      "-crf",
      renderMode === "preview" ? "21" : "16",
      "-profile:v",
      "high",
      "-level:v",
      "4.2",
      "-c:a",
      "aac",
      "-b:a",
      renderMode === "preview" ? "192k" : "256k",
      "-t",
      outputDuration.toFixed(6),
      "-shortest",
      "-movflags",
      "+faststart",
      outputPath,
    ]);

    const outputProbe = await probeOutputMedia(outputPath);
    const durationDifference = Math.abs(outputProbe.duration - outputDuration);
    const outputStats = await stat(outputPath);
    const timingIsValid = timingSegments.every(
      (segment, index) =>
        segment.startTime >= 0 &&
        segment.endTime > segment.startTime &&
        (index === 0 ||
          Math.abs(segment.startTime - timingSegments[index - 1].endTime) <
            0.001),
    );
    const metadataIsPresent = timedAyahs.every((ayah) =>
      assContent.includes(
        `${escapeSafeAssText(surahName)} • Ayah ${ayah.numberInSurah}`,
      ),
    );

    if (
      !outputStats.isFile() ||
      outputStats.size <= 0 ||
      !outputProbe.hasAudio ||
      !outputProbe.hasVideo ||
      !Number.isFinite(outputProbe.duration) ||
      durationDifference > 0.35 ||
      !timingIsValid ||
      !metadataIsPresent ||
      captionLayouts.some((layout) => !layout.fitsFrame)
      || outputProbe.width !== outputWidth
      || outputProbe.height !== outputHeight
    ) {
      throw new Error(
        `Export validation failed (duration difference: ${durationDifference.toFixed(3)}s).`,
      );
    }

    console.log("Export validation passed:", {
      renderMode,
      audioAndVideoDuration: outputProbe.duration.toFixed(3),
      expectedDuration: outputDuration.toFixed(3),
      timingSegments: timingSegments.length,
      captionsInsideSafeFrame: true,
      surahMetadata: surahName,
      playable: true,
    });

    const outputVideo = await readFile(outputPath);
    const safeSurahName = surahName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "quran";
    const firstAyah = orderedAyahs[0].numberInSurah;
    const lastAyah = orderedAyahs.at(-1)!.numberInSurah;
    const filename = `${safeSurahName}-${reciter.id}-${firstAyah}-${lastAyah}${renderMode === "preview" ? "-preview" : ""}.mp4`;

    return new Response(new Uint8Array(outputVideo), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Quran-Reciter-Id": reciter.id,
        "X-Quran-Render-Mode": renderMode,
        "X-Quran-Translation": showTranslation ? translation.id : "off",
        "X-Export-Validated": "true",
      },
    });
  } catch (error) {
    console.error("Reel rendering error:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to render Reel." },
      { status: 500 },
    );
  } finally {
    if (workingDirectory) {
      await rm(workingDirectory, { recursive: true, force: true }).catch(console.error);
    }
  }
}
