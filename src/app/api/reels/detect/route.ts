import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextResponse } from "next/server";

import { analyzeAyahTheme } from "@/lib/ayah-themes";
import { getSurahSummaries } from "@/lib/quran-api";
import { detectQuranReference } from "@/lib/quran-detector";
import { RECITERS } from "@/lib/reciters";

export const runtime = "nodejs";

function ffprobePath() {
  const binary = path.join(process.cwd(), "node_modules", "ffprobe-static", "bin", process.platform, process.arch, process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
  return existsSync(binary) ? binary : "ffprobe";
}

function probe(file: string) {
  return new Promise<{ duration: number; width: number; height: number }>((resolve, reject) => {
    const child = spawn(ffprobePath(), ["-v", "error", "-show_entries", "format=duration:stream=width,height", "-of", "json", file], { windowsHide: true });
    let output = "";
    let error = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk));
    child.stderr.on("data", (chunk: Buffer) => (error += chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(error || "The uploaded reel is not playable."));
      const data = JSON.parse(output) as { format?: { duration?: string }; streams?: Array<{ width?: number; height?: number }> };
      const video = data.streams?.find((stream) => stream.width && stream.height);
      resolve({ duration: Number(data.format?.duration ?? 0), width: video?.width ?? 0, height: video?.height ?? 0 });
    });
  });
}

export async function POST(request: Request) {
  const folder = await mkdtemp(path.join(tmpdir(), "quran-reel-detect-"));
  try {
    const form = await request.formData();
    const upload = form.get("file");
    if (!(upload instanceof File) || upload.size === 0) return NextResponse.json({ error: "Choose a reel to analyze." }, { status: 400 });
    if (upload.size > 250 * 1024 * 1024) return NextResponse.json({ error: "Reel must be smaller than 250 MB." }, { status: 413 });
    const title = String(form.get("title") || upload.name);
    const description = String(form.get("description") || "");
    const filePath = path.join(folder, `upload${path.extname(upload.name) || ".mp4"}`);
    await writeFile(filePath, Buffer.from(await upload.arrayBuffer()));
    const [media, surahs] = await Promise.all([probe(filePath), getSurahSummaries()]);
    const quran = detectQuranReference({ title, description }, surahs);
    const searchable = `${title} ${description}`.toLowerCase();
    const reciter = RECITERS.find((item) => searchable.includes(item.displayName.toLowerCase()) || searchable.includes(item.id.replaceAll("-", " ")));
    const theme = analyzeAyahTheme(searchable);
    const ayahCount = quran.ayahFrom && quran.ayahTo ? quran.ayahTo - quran.ayahFrom + 1 : 0;
    const timingBoundaries = ayahCount
      ? Array.from({ length: ayahCount }, (_, index) => ({ ayahNumber: quran.ayahFrom! + index, startTime: (media.duration * index) / ayahCount, endTime: (media.duration * (index + 1)) / ayahCount }))
      : [];
    return NextResponse.json({
      quran,
      reciter: { id: reciter?.id ?? null, name: reciter?.displayName ?? "Not confidently detected", confidence: reciter ? 90 : 0 },
      translationStyle: { value: /translation|subtitle|english/i.test(searchable) ? "Translated subtitles" : "Needs visual review", confidence: /translation|subtitle|english/i.test(searchable) ? 75 : 0 },
      textPosition: { value: /\btop\b/i.test(searchable) ? "top" : /\bbottom\b/i.test(searchable) ? "bottom" : "center (estimated)", confidence: /\b(top|bottom)\b/i.test(searchable) ? 70 : 25 },
      backgroundMood: theme,
      media,
      timingBoundaries,
      timingMethod: timingBoundaries.length ? "Evenly estimated; review before recreation" : "Unavailable until Ayahs are confirmed",
      recreateUrl: quran.surahNumber && quran.ayahFrom ? `/quran/create?surah=${quran.surahNumber}&from=${quran.ayahFrom}&to=${quran.ayahTo ?? quran.ayahFrom}` : null,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not analyze this reel." }, { status: 500 });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
