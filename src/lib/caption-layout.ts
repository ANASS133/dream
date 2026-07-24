export type TextPosition = "top" | "center" | "bottom";

export type CaptionLayout = {
  arabicFontSize: number;
  translationFontSize: number;
  arabicLines: string[];
  translationLines: string[];
  estimatedHeight: number;
  maxTextWidth: number;
  horizontalMargin: number;
  fitsFrame: boolean;
};

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const SAFE_HORIZONTAL_MARGIN = 96;
export const MAX_TEXT_WIDTH = VIDEO_WIDTH - SAFE_HORIZONTAL_MARGIN * 2;
export const MAX_CAPTION_HEIGHT = 1300;
export const MIN_ARABIC_FONT_SIZE = 36;

const COMBINING_MARK = /\p{Mark}/u;

function estimatedGlyphWidth(character: string, fontSize: number, arabic: boolean) {
  if (COMBINING_MARK.test(character)) return 0;
  if (/\s/u.test(character)) return fontSize * 0.28;
  if (!arabic && /[ilI1.,'’]/u.test(character)) return fontSize * 0.27;
  if (!arabic && /[MW@]/u.test(character)) return fontSize * 0.88;
  return fontSize * (arabic ? 0.58 : 0.52);
}

export function estimateLineWidth(text: string, fontSize: number, arabic: boolean) {
  return Array.from(text).reduce(
    (width, character) => width + estimatedGlyphWidth(character, fontSize, arabic),
    0,
  );
}

function splitOversizedWord(word: string, fontSize: number, arabic: boolean) {
  const chunks: string[] = [];
  let chunk = "";
  for (const character of Array.from(word)) {
    if (chunk && estimateLineWidth(chunk + character, fontSize, arabic) > MAX_TEXT_WIDTH) {
      chunks.push(chunk);
      chunk = character;
    } else {
      chunk += character;
    }
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}

export function wrapCaptionText(text: string, fontSize: number, arabic: boolean) {
  const lines: string[] = [];
  for (const paragraph of text.trim().split(/\r?\n/u)) {
    const words = paragraph.trim().split(/\s+/u).filter(Boolean);
    let line = "";
    for (const originalWord of words) {
      const pieces = estimateLineWidth(originalWord, fontSize, arabic) > MAX_TEXT_WIDTH
        ? splitOversizedWord(originalWord, fontSize, arabic)
        : [originalWord];
      for (const word of pieces) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && estimateLineWidth(candidate, fontSize, arabic) > MAX_TEXT_WIDTH) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

export function fitCaptionLayout(
  arabicText: string,
  translationText: string,
  requestedArabicFontSize: number,
  showTranslation: boolean,
): CaptionLayout {
  const requestedSize = Math.min(Math.max(Math.round(requestedArabicFontSize), MIN_ARABIC_FONT_SIZE), 80);

  for (let arabicFontSize = requestedSize; arabicFontSize >= MIN_ARABIC_FONT_SIZE; arabicFontSize -= 2) {
    const translationFontSize = Math.max(20, Math.min(34, Math.round(arabicFontSize * 0.5)));
    const arabicLines = wrapCaptionText(arabicText, arabicFontSize, true);
    const translationLines = showTranslation
      ? wrapCaptionText(translationText, translationFontSize, false)
      : [];
    const estimatedHeight =
      arabicLines.length * arabicFontSize * 1.62 +
      translationLines.length * translationFontSize * 1.38 +
      (showTranslation ? 96 : 62) +
      54;
    const allLinesFit =
      arabicLines.every((line) => estimateLineWidth(line, arabicFontSize, true) <= MAX_TEXT_WIDTH) &&
      translationLines.every((line) => estimateLineWidth(line, translationFontSize, false) <= MAX_TEXT_WIDTH);

    if (allLinesFit && estimatedHeight <= MAX_CAPTION_HEIGHT) {
      return { arabicFontSize, translationFontSize, arabicLines, translationLines, estimatedHeight, maxTextWidth: MAX_TEXT_WIDTH, horizontalMargin: SAFE_HORIZONTAL_MARGIN, fitsFrame: true };
    }
  }

  const arabicFontSize = MIN_ARABIC_FONT_SIZE;
  const translationFontSize = 20;
  const arabicLines = wrapCaptionText(arabicText, arabicFontSize, true);
  const translationLines = showTranslation ? wrapCaptionText(translationText, translationFontSize, false) : [];
  return {
    arabicFontSize,
    translationFontSize,
    arabicLines,
    translationLines,
    estimatedHeight: arabicLines.length * arabicFontSize * 1.62 + translationLines.length * translationFontSize * 1.38 + 150,
    maxTextWidth: MAX_TEXT_WIDTH,
    horizontalMargin: SAFE_HORIZONTAL_MARGIN,
    fitsFrame: false,
  };
}

export function getAssAlignment(position: TextPosition) {
  if (position === "top") return 8;
  if (position === "bottom") return 2;
  return 5;
}

export function buildCoverFilters(width: number, height: number) {
  return [
    `scale=${width}:${height}:force_original_aspect_ratio=increase:force_divisible_by=2`,
    `crop=${width}:${height}:(iw-${width})/2:(ih-${height})/2`,
    "setsar=1",
  ];
}

export function buildCaptionBackdropFilter(position: TextPosition) {
  const top = position === "top" ? 0.07 : position === "bottom" ? 0.27 : 0.17;
  return `drawbox=x=iw*0.04:y=ih*${top}:w=iw*0.92:h=ih*0.66:color=black@0.24:t=fill`;
}
