import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import fsPromises from "fs/promises";
import https from "https";
import http from "http";
import ffmpeg from "@/lib/ffmpeg";

type RenderRequestBody = {
  surahNumber: number;
  surahName: string;
  ayahFrom: number;
  ayahTo: number;
  arabicText: string;
  englishText: string;
  audioUrl?: string;
  videoUrl: string;
};

function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);

    function get(currentUrl: string, maxRedirects = 5) {
      if (maxRedirects <= 0) {
        reject(new Error("Too many redirects"));
        return;
      }

      const client = currentUrl.startsWith("https") ? https : http;
      const req = client.get(
        currentUrl,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
        },
        (res) => {
          if (
            res.statusCode &&
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            const redirectUrl = new URL(res.headers.location, currentUrl).toString();
            get(redirectUrl, maxRedirects - 1);
            return;
          }

          if (!res.statusCode || res.statusCode !== 200) {
            reject(
              new Error(
                `Failed to download ${currentUrl}: HTTP ${res.statusCode}`,
              ),
            );
            return;
          }

          res.pipe(file);
          file.on("finish", () => {
            file.close(() => resolve());
          });
        },
      );

      req.on("error", (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    }

    get(url);
  });
}

export async function POST(request: Request) {
  let tempVideoPath: string | null = null;
  let tempAudioPath: string | null = null;

  try {
    const body = (await request.json()) as RenderRequestBody;

    const {
      surahNumber,
      surahName,
      ayahFrom,
      ayahTo,
      arabicText,
      englishText,
      audioUrl,
      videoUrl,
    } = body;

    if (!videoUrl) {
      return NextResponse.json(
        { error: "Background video URL is required." },
        { status: 400 },
      );
    }

    const publicRenderedDir = path.join(process.cwd(), "public", "rendered");
    if (!fs.existsSync(publicRenderedDir)) {
      await fsPromises.mkdir(publicRenderedDir, { recursive: true });
    }

    const finalAudioUrl =
      audioUrl ||
      `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${surahNumber}.mp3`;

    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    tempVideoPath = path.join(publicRenderedDir, `temp-video-${uniqueId}.mp4`);
    tempAudioPath = path.join(publicRenderedDir, `temp-audio-${uniqueId}.mp3`);

    // Download inputs to temp files locally
    await Promise.all([
      downloadFile(videoUrl, tempVideoPath),
      downloadFile(finalAudioUrl, tempAudioPath),
    ]);

    const timestamp = Date.now();
    const outputFilename = `reel-surah${surahNumber}-${ayahFrom}-${ayahTo}-${timestamp}.mp4`;
    const outputPath = path.join(publicRenderedDir, outputFilename);

    await new Promise<void>((resolve, reject) => {
      const command = ffmpeg()
        .input(tempVideoPath!)
        .input(tempAudioPath!)
        .outputOptions([
          "-c:v libx264",
          "-preset slow",
          "-crf 16",
          "-profile:v high",
          "-level:v 4.2",
          "-c:a aac",
          "-b:a 256k",
          "-map 0:v:0",
          "-map 1:a:0",
          "-shortest",
          "-vf scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920",
        ])
        .output(outputPath);

      command.on("end", () => {
        resolve();
      });

      command.on("error", (err) => {
        console.error("FFmpeg render error:", err);
        reject(err);
      });

      command.run();
    });

    const publicUrl = `/rendered/${outputFilename}`;

    return NextResponse.json({
      success: true,
      videoUrl: publicUrl,
      outputFilename,
      surahName,
      ayahRange: `${ayahFrom}–${ayahTo}`,
      renderedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Render API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Video rendering failed.",
      },
      { status: 500 },
    );
  } finally {
    // Cleanup temporary files asynchronously
    if (tempVideoPath && fs.existsSync(tempVideoPath)) {
      fsPromises.unlink(tempVideoPath).catch(() => {});
    }
    if (tempAudioPath && fs.existsSync(tempAudioPath)) {
      fsPromises.unlink(tempAudioPath).catch(() => {});
    }
  }
}
