import { describe, expect, it } from "vitest";
import { buildArabicAssText, buildAssSubtitles } from "./ass-subtitles";
import { buildCoverFilters, estimateLineWidth, fitCaptionLayout, MAX_TEXT_WIDTH } from "./caption-layout";

const longArabic = "يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ وَاذْكُرُوا نِعْمَةَ اللَّهِ عَلَيْكُمْ";
const longEnglish = "O believers, seek comfort in patience and prayer. Surely Allah is truly with those who are patient, steadfast, and mindful in every circumstance.";

function stripAssFormatting(value: string) {
  return value.replace(/\{[^}]*}/g, "").replace(/\\N/g, " ").replace(/[\u2067\u2069]/g, "").replace(/\s+/g, " ").trim();
}

describe("caption rendering", () => {
  it("wraps a long Arabic Ayah into safe lines", () => {
    const layout = fitCaptionLayout(longArabic.repeat(3), "", 72, false);
    expect(layout.arabicLines.length).toBeGreaterThan(1);
    expect(layout.arabicLines.every((line) => estimateLineWidth(line, layout.arabicFontSize, true) <= MAX_TEXT_WIDTH)).toBe(true);
    expect(layout.fitsFrame).toBe(true);
  });

  it("wraps a long English translation without overflow", () => {
    const layout = fitCaptionLayout(longArabic, longEnglish.repeat(4), 68, true);
    expect(layout.translationLines.length).toBeGreaterThan(1);
    expect(layout.translationLines.every((line) => estimateLineWidth(line, layout.translationFontSize, false) <= MAX_TEXT_WIDTH)).toBe(true);
    expect(layout.arabicFontSize).toBeLessThanOrEqual(68);
  });

  it("preserves the original logical Arabic word order and adds RTL isolation", () => {
    const layout = fitCaptionLayout(longArabic, "", 60, false);
    const rendered = buildArabicAssText(layout);
    expect(rendered).toContain("\u2067");
    expect(stripAssFormatting(rendered)).toBe(longArabic);
  });

  it("renders correct metadata with an even outline and no offset shadow", () => {
    const layout = fitCaptionLayout(longArabic, longEnglish, 60, true);
    const ass = buildAssSubtitles([{ numberInSurah: 255, arabicText: longArabic, englishText: longEnglish, duration: 8, start: 0, end: 8 }], [layout], "Al-Baqarah", true, "center");
    expect(ass).toContain("Al-Baqarah • Ayah 255");
    expect(ass).toContain("\\bord4\\shad0");
    expect(ass).toContain(",1,4,0,5,");
  });

  it("can remove text shadows and apply a custom accent", () => {
    const layout = fitCaptionLayout(longArabic, longEnglish, 60, true);
    const ass = buildAssSubtitles(
      [{ numberInSurah: 1, arabicText: longArabic, englishText: longEnglish, duration: 4, start: 0, end: 4 }],
      [layout],
      "Al-Fatihah",
      true,
      "center",
      { textShadow: false, accentColor: "#f5c451" },
    );
    expect(ass).toContain("\\bord0\\shad0");
    expect(ass).toContain("&H51C4F5&");
  });

  it("uses scale-to-cover and a centered crop for a bar-free 9:16 frame", () => {
    expect(buildCoverFilters(1080, 1920)).toEqual([
      "scale=1080:1920:force_original_aspect_ratio=increase:force_divisible_by=2:flags=lanczos",
      "crop=1080:1920:(iw-1080)/2:(ih-1920)/2",
      "setsar=1",
    ]);
  });

  it("allows short Arabic captions to render at 150px", () => {
    const layout = fitCaptionLayout("الله أكبر", "", 150, false);
    expect(layout.arabicFontSize).toBe(150);
    expect(layout.fitsFrame).toBe(true);
  });
});
