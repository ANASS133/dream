import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import path from "path";
import fs from "fs";

function getFfmpegPath(): string {
  const localBinary = path.join(
    process.cwd(),
    "node_modules",
    "ffmpeg-static",
    process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg",
  );

  if (fs.existsSync(localBinary)) {
    return localBinary;
  }

  return (typeof ffmpegStatic === "string" ? ffmpegStatic : null) || "ffmpeg";
}

const resolvedPath = getFfmpegPath();
if (resolvedPath) {
  ffmpeg.setFfmpegPath(resolvedPath);
}

export default ffmpeg;
