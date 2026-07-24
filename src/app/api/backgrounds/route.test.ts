import { describe, expect, it } from "vitest";

import { chooseBestPortraitFile } from "./route";

const file = (id: number, width: number, height: number) => ({
  id,
  quality: "hd",
  file_type: "video/mp4",
  width,
  height,
  link: `https://example.com/${id}.mp4`,
});

describe("background source quality", () => {
  it("prefers native 1080p portrait video over a closer low-resolution file", () => {
    const selected = chooseBestPortraitFile([
      file(1, 720, 1280),
      file(2, 1440, 2560),
      file(3, 1080, 1920),
    ]);

    expect(selected?.id).toBe(3);
  });

  it("uses the largest portrait source when every option requires upscaling", () => {
    const selected = chooseBestPortraitFile([
      file(1, 360, 640),
      file(2, 720, 1280),
      file(3, 640, 360),
    ]);

    expect(selected?.id).toBe(2);
  });
});
