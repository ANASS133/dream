import { getAssAlignment, SAFE_HORIZONTAL_MARGIN, type CaptionLayout, type TextPosition } from "./caption-layout";

export type AssTimedAyah = { numberInSurah: number; arabicText: string; englishText: string; duration: number; start: number; end: number };
const RTL_ISOLATE = "\u2067";
const POP_ISOLATE = "\u2069";

export function formatAssTime(seconds: number) {
  const value = Math.max(0, Math.round(seconds * 100));
  const hours = Math.floor(value / 360_000);
  const minutes = Math.floor((value % 360_000) / 6_000);
  const wholeSeconds = Math.floor((value % 6_000) / 100);
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(wholeSeconds).padStart(2, "0")}.${String(value % 100).padStart(2, "0")}`;
}

export function escapeAssText(value: string) {
  return value.replace(/\\/g, "＼").replace(/{/g, "｛").replace(/}/g, "｝").replace(/\r?\n/g, " ").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function buildArabicAssText(layout: CaptionLayout, duration: number, highlighting: boolean) {
  const allWords = layout.arabicLines.flatMap((line) => line.split(/\s+/u).filter(Boolean));
  const totalCentiseconds = Math.max(allWords.length, Math.round(duration * 100));
  let wordIndex = 0;
  return layout.arabicLines.map((line) => {
    const rendered = line.split(/\s+/u).filter(Boolean).map((word) => {
      const escaped = escapeAssText(word);
      if (!highlighting) return escaped;
      const wordDuration = Math.floor(totalCentiseconds / allWords.length) + (wordIndex < totalCentiseconds % allWords.length ? 1 : 0);
      wordIndex += 1;
      return `{\\kf${wordDuration}}${escaped}`;
    }).join(" ");
    return `${RTL_ISOLATE}${rendered}${POP_ISOLATE}`;
  }).join("\\N");
}

export function buildAssSubtitles(ayahs: AssTimedAyah[], layouts: CaptionLayout[], surahName: string, showTranslation: boolean, textPosition: TextPosition, wordHighlighting: boolean) {
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Ayah,Noto Naskh Arabic,60,&H00FFFFFF,&H006EE7B7,&H00000000,&H70000000,-1,0,0,0,100,100,0,0,1,0,3,5,${SAFE_HORIZONTAL_MARGIN},${SAFE_HORIZONTAL_MARGIN},170,1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text`;
  const alignment = getAssAlignment(textPosition);
  const events = ayahs.map((ayah, index) => {
    const layout = layouts[index];
    const arabic = buildArabicAssText(layout, ayah.duration, wordHighlighting);
    const english = layout.translationLines.map(escapeAssText).join("\\N");
    const reference = escapeAssText(`${surahName} • Ayah ${ayah.numberInSurah}`);
    const translation = showTranslation ? `\\N\\N{\\fnArial\\fs${layout.translationFontSize}\\b0\\q2\\bord0\\shad2\\blur0.7}${english}` : "";
    const text = `{\\an${alignment}\\fnNoto Naskh Arabic\\fs${layout.arabicFontSize}\\b1\\q2\\bord0\\shad3\\blur0.8}${arabic}${translation}\\N\\N{\\fnArial\\fs25\\b0\\c&H6EE7B7&\\bord0\\shad2\\blur0.6\\q2}${reference}`;
    return `Dialogue: 0,${formatAssTime(ayah.start)},${formatAssTime(ayah.end)},Ayah,,0,0,0,,${text}`;
  });
  return `${header}\n${events.join("\n")}\n`;
}
