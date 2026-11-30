import sharp from "sharp";
import { expect, test } from "vitest";
import { renderResultOg } from "../src/og/render.ts";
import { loadNewYearHobby } from "../src/tests/new-year-hobby/load.ts";

test("결과 OG는 1200x630 PNG", async () => {
  const content = loadNewYearHobby();
  const result = content.results.find((entry) => entry.id === "office-band");
  if (!result) throw new Error("office-band");
  const png = await renderResultOg({ groupName: result.groupName, name: result.name, scene: result.scene, imagePath: result.imagePath, source: content.ui.title });
  const meta = await sharp(png).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(["png", 1200, 630]);
}, 60_000);

test("D93 문자가 든 글은 그리지 않음", async () => {
  const result = loadNewYearHobby().results[0];
  if (!result) throw new Error("결과 없음");
  await expect(renderResultOg({ groupName: "a·b", name: result.name, scene: result.scene, imagePath: result.imagePath, source: "x" })).rejects.toThrow(/D93/);
});
