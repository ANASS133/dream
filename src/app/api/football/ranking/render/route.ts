import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { isRankingDraft, type RankingDraft, type RankingItem } from "@/lib/football-ranking";

export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const binary = () => { const local = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"); return existsSync(local) ? local : (typeof ffmpegPath === "string" ? ffmpegPath : "ffmpeg"); };
const time = (seconds: number) => { const value = Math.round(seconds * 100); return `${Math.floor(value / 360000)}:${String(Math.floor(value % 360000 / 6000)).padStart(2, "0")}:${String(Math.floor(value % 6000 / 100)).padStart(2, "0")}.${String(value % 100).padStart(2, "0")}`; };
const safe = (value: string) => value.replace(/\\/g, "／").replace(/[{}]/g, "").replace(/\r?\n/g, " ").trim();
const filterPath = (value: string) => value.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
type Window = { item: RankingItem; start: number; end: number };

function event(start: number, end: number, kicker: string, title: string, body: string, draft: RankingDraft, rank?: number) {
  const align = draft.subtitle.position === "top" ? 8 : draft.subtitle.position === "center" ? 5 : 2;
  const animation = draft.animations ? rank === 1 ? "{\\fad(180,220)\\t(0,500,\\fscx125\\fscy125)\\t(500,850,\\fscx100\\fscy100)}" : "{\\fad(220,220)\\t(0,350,\\fscx110\\fscy110)\\t(350,650,\\fscx100\\fscy100)}" : "";
  const rankText = rank ? `{\\an7\\fs${rank === 1 ? 150 : 125}\\c&H72F2BE&\\bord5}#${rank}\\N` : "";
  return `Dialogue: 0,${time(start)},${time(end)},Base,,90,90,150,,${animation}${rankText}{\\an${align}\\fn${draft.subtitle.font}\\fs25\\c&H72F2BE&}${safe(kicker.toUpperCase())}\\N\\N{\\fs${draft.subtitle.size}\\b1\\bord4\\c&HFFFFFF&}${safe(title.toUpperCase())}\\N\\N{\\fnArial\\fs30\\b0\\bord2\\c&HE2E8F0&}${safe(body)}`;
}
function timeline(draft: RankingDraft) {
  let cursor = 0; const events: string[] = []; const windows: Window[] = [];
  events.push(event(cursor, cursor += 2.8, `Top ${draft.rankingSize}`, draft.hook, draft.title, draft));
  if (draft.introduction.trim()) events.push(event(cursor, cursor += 2.8, "The countdown", draft.introduction, `${draft.rankingSize} contenders · one number one`, draft));
  draft.items.forEach((item) => { const start = cursor; cursor += item.duration; windows.push({ item, start, end: cursor }); events.push(event(start, cursor, item.club || item.country, item.name, `${item.statistic}  ·  ${item.explanation}${item.subtitle ? `  ·  ${item.subtitle}` : ""}`, draft, item.rank)); });
  const recap = draft.items.map((item) => `#${item.rank} ${item.name}`).join("   ·   "); events.push(event(cursor, cursor += 3, "Final ranking", draft.title, recap, draft));
  events.push(event(cursor, cursor += 3.5, "Your turn", draft.finalQuestion, "Tell us in the comments", draft));
  return { events, windows, duration: cursor };
}
function ass(draft: RankingDraft, events: string[]) { return `[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Base,${draft.subtitle.font},54,&H00FFFFFF,&H0072F2BE,&H00000000,&H70000000,-1,0,0,0,100,100,0,0,1,4,0,5,90,90,150,1\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n${events.join("\n")}\n`; }
function run(args: string[]) { return new Promise<void>((resolve, reject) => { const child = spawn(binary(), args, { windowsHide: true }); let error = ""; child.stderr.on("data", (chunk: Buffer) => { error += chunk; }); child.on("error", reject); child.on("close", (code) => code === 0 ? resolve() : reject(new Error(error || `FFmpeg exited with ${code}`))); }); }

export async function POST(request: Request) {
  let work: string | null = null;
  try {
    const form = await request.formData(); const draft = JSON.parse(String(form.get("project") ?? "null")) as unknown;
    if (!isRankingDraft(draft)) return Response.json({ error: "Invalid ranking project or item count." }, { status: 400 });
    if (draft.items.some((item) => !item.name.trim() || item.duration < 1 || item.duration > 8)) return Response.json({ error: "Every ranking item needs a name and a duration between 1 and 8 seconds." }, { status: 400 });
    work = await mkdtemp(path.join(tmpdir(), "football-ranking-")); const data = timeline(draft); const subtitlePath = path.join(work, "ranking.ass"); const output = path.join(work, "ranking.mp4"); await writeFile(subtitlePath, ass(draft, data.events), "utf8");
    const background = draft.template === "breaking-news" ? "0x160707" : draft.template === "clean-sports" ? "0x17210e" : "0x07101b";
    const args = ["-y", "-f", "lavfi", "-i", `color=c=${background}:s=1080x1920:r=30:d=${data.duration}`, "-f", "lavfi", "-i", `anullsrc=channel_layout=stereo:sample_rate=48000:d=${data.duration}`];
    const overlays: Array<{ index: number; start: number; end: number }> = []; let inputIndex = 2;
    for (const window of data.windows) {
      const video = form.get(`video-${window.item.id}`); const image = form.get(`image-${window.item.id}`); const media = video instanceof File && video.size > 0 ? video : image instanceof File && image.size > 0 ? image : null;
      if (!media) continue; if (media.size > 60_000_000) throw new Error(`${window.item.name} media is larger than 60 MB.`); const isVideo = media.type.startsWith("video/"); if (!isVideo && !media.type.startsWith("image/")) throw new Error(`${window.item.name} media type is not supported.`);
      const mediaPath = path.join(work, `media-${window.item.id}${isVideo ? ".mp4" : media.type.includes("png") ? ".png" : ".jpg"}`); await writeFile(mediaPath, new Uint8Array(await media.arrayBuffer())); args.push(...(isVideo ? ["-stream_loop", "-1"] : ["-loop", "1"]), "-i", mediaPath); overlays.push({ index: inputIndex++, start: window.start, end: window.end });
    }
    const music = form.get("music"); let musicIndex: number | null = null; if (music instanceof File && music.size > 0) { if (music.size > 30_000_000) throw new Error("Music is larger than 30 MB."); const musicPath = path.join(work, "music"); await writeFile(musicPath, new Uint8Array(await music.arrayBuffer())); args.push("-stream_loop", "-1", "-i", musicPath); musicIndex = inputIndex++; }
    const filters: string[] = []; let base = "0:v";
    overlays.forEach((overlay, index) => { const mediaLabel = `m${index}`; const out = `o${index}`; filters.push(`[${overlay.index}:v]scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,format=rgba,colorchannelmixer=aa=0.58[${mediaLabel}]`); filters.push(`[${base}][${mediaLabel}]overlay=0:0:enable='between(t,${overlay.start.toFixed(3)},${overlay.end.toFixed(3)})'[${out}]`); base = out; });
    filters.push(`[${base}]ass='${filterPath(subtitlePath)}'${draft.progressIndicator ? `,drawbox=x=0:y=0:w=iw*t/${data.duration.toFixed(3)}:h=10:color=0xbef264:t=fill` : ""}[video]`);
    const audioSource = musicIndex ?? 1; const fadeOutStart = Math.max(0, data.duration - draft.music.fadeOut); filters.push(`[${audioSource}:a]volume=${musicIndex === null ? 0 : draft.music.volume / 100},afade=t=in:st=0:d=${draft.music.fadeIn},afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${draft.music.fadeOut}[audio]`);
    args.push("-filter_complex", filters.join(";"), "-map", "[video]", "-map", "[audio]", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", data.duration.toFixed(3), output);
    await run(args); const info = await stat(output); if (!info.isFile() || info.size <= 0) throw new Error("Rendered ranking MP4 is empty."); return new Response(new Uint8Array(await readFile(output)), { headers: { "Content-Type": "video/mp4", "Content-Disposition": "attachment; filename=football-ranking.mp4", "Cache-Control": "no-store" } });
  } catch (error) { console.error("Ranking render error:", error); return Response.json({ error: error instanceof Error ? error.message : "Unable to render ranking reel." }, { status: 500 }); } finally { if (work) await rm(work, { recursive: true, force: true }).catch(() => undefined); }
}
