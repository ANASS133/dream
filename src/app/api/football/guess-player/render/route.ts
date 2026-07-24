import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";

import { guessDraftDuration, hasValidGuessDraft, type GuessPlayerDraft } from "@/lib/guess-player";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const binary = () => { const local = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"); return existsSync(local) ? local : (typeof ffmpegPath === "string" ? ffmpegPath : "ffmpeg"); };
const assTime = (seconds: number) => { const value = Math.round(seconds * 100); return `${Math.floor(value / 360000)}:${String(Math.floor(value % 360000 / 6000)).padStart(2, "0")}:${String(Math.floor(value % 6000 / 100)).padStart(2, "0")}.${String(value % 100).padStart(2, "0")}`; };
const escapeAss = (value: string) => value.replace(/\\/g, "／").replace(/[{}]/g, "").replace(/\r?\n/g, " ").trim();
const filterPath = (value: string) => value.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

function assEvent(start: number, end: number, kicker: string, title: string, body: string, alignment: number, size: number, font: string) {
  const animation = "{\\fad(220,220)\\t(0,350,\\fscx108\\fscy108)\\t(350,650,\\fscx100\\fscy100)}";
  const text = `${animation}{\\an${alignment}\\fn${font}\\fs26\\b1\\c&H72F2BE&}${escapeAss(kicker.toUpperCase())}\\N\\N{\\fs${size}\\b1\\bord4\\shad0\\c&HFFFFFF&}${escapeAss(title.toUpperCase())}\\N\\N{\\fnArial\\fs30\\b0\\bord2\\c&HE2E8F0&}${escapeAss(body)}`;
  return `Dialogue: 0,${assTime(start)},${assTime(end)},Base,,100,100,170,,${text}`;
}

function buildAss(draft: GuessPlayerDraft) {
  const alignment = draft.subtitle.position === "top" ? 8 : draft.subtitle.position === "bottom" ? 2 : 5;
  const events: string[] = [];
  let cursor = 0;
  events.push(assEvent(cursor, cursor += 2.8, `${draft.difficulty} challenge`, "Can you guess the player?", "Watch every clue", alignment, draft.subtitle.size, draft.subtitle.font));
  draft.clues.forEach((clue, index) => events.push(assEvent(cursor, cursor += clue.duration, clue.label, clue.value, `Clue ${index + 1} of ${draft.clues.length}`, alignment, draft.subtitle.size, draft.subtitle.font)));
  for (const number of [3, 2, 1]) events.push(assEvent(cursor, cursor += 0.7, "Lock in your answer", String(number), "", 5, Math.min(150, draft.subtitle.size + 42), draft.subtitle.font));
  events.push(assEvent(cursor, cursor + 4.5, "The player is", draft.playerName, `${draft.currentClub}  ·  Did you get it right?`, 2, draft.subtitle.size, draft.subtitle.font));
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Base,Arial,54,&H00FFFFFF,&H0072F2BE,&H00000000,&H70000000,-1,0,0,0,100,100,0,0,1,4,0,5,100,100,170,1\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n${events.join("\n")}\n`;
}

function run(args: string[]) { return new Promise<void>((resolve, reject) => { const child = spawn(binary(), args, { windowsHide: true }); let error = ""; child.stderr.on("data", (chunk: Buffer) => { error += chunk.toString(); }); child.on("error", reject); child.on("close", (code) => code === 0 ? resolve() : reject(new Error(error || `FFmpeg exited with ${code}`))); }); }

async function revealImageBytes(draft: GuessPlayerDraft, uploaded: FormDataEntryValue | null) {
  if (uploaded instanceof File && uploaded.size > 0) { if (uploaded.size > 15_000_000 || !uploaded.type.startsWith("image/")) throw new Error("Reveal image must be an image smaller than 15 MB."); return { bytes: new Uint8Array(await uploaded.arrayBuffer()), extension: uploaded.type.includes("png") ? ".png" : ".jpg" }; }
  const match = draft.revealImageDataUrl?.match(/^data:(image\/(?:png|jpeg|jpg));base64,(.+)$/);
  return match ? { bytes: new Uint8Array(Buffer.from(match[2], "base64")), extension: match[1].includes("png") ? ".png" : ".jpg" } : null;
}

export async function POST(request: Request) {
  let work: string | null = null;
  try {
    const form = await request.formData();
    const draft = JSON.parse(String(form.get("project") ?? "null")) as unknown;
    if (!hasValidGuessDraft(draft) || draft.clues.length < 1 || draft.clues.length > 12) return Response.json({ error: "Invalid Guess the Player draft." }, { status: 400 });
    if (draft.clues.some((clue) => !clue.value.trim() || clue.duration < 1 || clue.duration > 7)) return Response.json({ error: "Every clue needs text and a duration between 1 and 7 seconds." }, { status: 400 });
    const music = form.get("music");
    if (music instanceof File && music.size > 30_000_000) return Response.json({ error: "Music must be smaller than 30 MB." }, { status: 400 });
    work = await mkdtemp(path.join(tmpdir(), "guess-player-"));
    const ass = path.join(work, "timeline.ass"); const output = path.join(work, "guess-player.mp4");
    await writeFile(ass, buildAss(draft), "utf8");
    const image = await revealImageBytes(draft, form.get("revealImage"));
    let imagePath: string | null = null; if (image) { imagePath = path.join(work, `reveal${image.extension}`); await writeFile(imagePath, image.bytes); }
    let musicPath: string | null = null; if (music instanceof File && music.size > 0) { musicPath = path.join(work, "music-upload"); await writeFile(musicPath, new Uint8Array(await music.arrayBuffer())); }
    const duration = guessDraftDuration(draft); const revealStart = duration - 4.5;
    const args = ["-y", "-f", "lavfi", "-i", `color=c=0x080d05:s=1080x1920:r=30:d=${duration.toFixed(3)}`];
    let inputIndex = 1; let imageIndex: number | null = null; let musicIndex: number | null = null;
    if (imagePath) { imageIndex = inputIndex++; args.push("-loop", "1", "-i", imagePath); }
    if (musicPath) { musicIndex = inputIndex++; args.push("-stream_loop", "-1", "-i", musicPath); }
    const filters: string[] = [];
    let videoLabel = "0:v";
    if (imageIndex !== null) { filters.push(`[${imageIndex}:v]scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,format=rgba,colorchannelmixer=aa=0.62[reveal]`); filters.push(`[0:v][reveal]overlay=0:0:enable='gte(t,${revealStart.toFixed(3)})'[withreveal]`); videoLabel = "withreveal"; }
    filters.push(`[${videoLabel}]ass='${filterPath(ass)}'[video]`);
    if (musicIndex !== null) { const outStart = Math.max(0, duration - draft.music.fadeOut); filters.push(`[${musicIndex}:a]volume=${Math.max(0, Math.min(100, draft.music.volume)) / 100},afade=t=in:st=0:d=${draft.music.fadeIn},afade=t=out:st=${outStart.toFixed(3)}:d=${draft.music.fadeOut}[audio]`); }
    args.push("-filter_complex", filters.join(";"), "-map", "[video]");
    if (musicIndex !== null) args.push("-map", "[audio]", "-c:a", "aac", "-b:a", "192k");
    args.push("-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-t", duration.toFixed(3), output);
    await run(args);
    const info = await stat(output); if (!info.isFile() || info.size <= 0) throw new Error("Rendered MP4 is empty.");
    return new Response(new Uint8Array(await readFile(output)), { headers: { "Content-Type": "video/mp4", "Content-Disposition": `attachment; filename="guess-${draft.playerName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mp4"`, "Cache-Control": "no-store" } });
  } catch (error) { console.error("Guess Player render error:", error); return Response.json({ error: error instanceof Error ? error.message : "Unable to render Guess the Player reel." }, { status: 500 }); }
  finally { if (work) await rm(work, { recursive: true, force: true }).catch(() => undefined); }
}
