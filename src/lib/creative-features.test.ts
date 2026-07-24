import { describe, expect, it } from "vitest";
import { analyzeAyahTheme } from "./ayah-themes";
import { createPublishingKit } from "./reel-metadata";
import { getVisualTemplate, VISUAL_TEMPLATES } from "./visual-templates";

describe("creative reel features", () => {
  it("offers eight unique visual templates", () => {
    expect(VISUAL_TEMPLATES).toHaveLength(8);
    expect(new Set(VISUAL_TEMPLATES.map((item) => item.id)).size).toBe(8);
    expect(getVisualTemplate("ramadan-night").name).toBe("Ramadan Night");
  });
  it("matches mercy and warning backgrounds", () => {
    expect(analyzeAyahTheme("the Most Merciful and forgiving").id).toBe("mercy");
    expect(analyzeAyahTheme("a warning of punishment and fire").id).toBe("warning");
  });
  it("creates complete publishing credits", () => {
    const kit = createPublishingKit({ surahName: "Taha", fromAyah: 2, toAyah: 4, reciterName: "Mishary Rashid Alafasy", translationLanguage: "English" });
    expect(kit.title).toContain("Taha 2–4");
    expect(kit.description).toContain("Mishary Rashid Alafasy");
    expect(kit.hashtags).toContain("#Quran");
  });
});
