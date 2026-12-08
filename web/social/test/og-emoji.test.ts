import { describe, expect, test } from "vitest";
import { NOTO_EMOJI, emojiCode, emojiSegments, missingEmoji } from "../src/og/emoji.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";

describe("OG 이모지(Noto Emoji SVG)", () => {
  test("파일 이름 코드: 코드포인트 소문자 16진을 _로 잇고 FE0F는 뺌(ZWJ는 남김)", () => {
    expect(emojiCode("🔥")).toBe("1f525");
    expect(emojiCode("❤️‍🔥")).toBe("2764_200d_1f525");
    expect(emojiCode("☺️")).toBe("263a");
  });

  test("글에서 이모지만 글자 묶음 단위로 찾음(숫자, 한글, 문장 부호는 아님)", () => {
    expect(emojiSegments('쏟아진 "🔥" 180도 ❤️‍🔥!')).toEqual(["🔥", "❤️‍🔥"]);
  });

  test("OG에 들어가는 글(결과 49개 이름과 장면, saveHeader)의 이모지는 모두 표에 있음", () => {
    const content = loadNewYearResolution();
    const texts = [content.ui.saveHeader, ...content.results.flatMap((result) => [result.name, result.scene])];
    expect(missingEmoji(texts)).toEqual([]);
    expect(Object.keys(NOTO_EMOJI)).toContain("1f525");
  });

  test("표에 없는 이모지를 알림", () => {
    expect(missingEmoji(["가 🦄 나"])).toEqual(["1f984"]);
  });
});
