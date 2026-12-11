import { describe, expect, test } from "vitest";
import { wrapText } from "../src/scripts/canvas-text.ts";
import { saveImageTexts } from "../src/scripts/save-image.ts";

describe("저장 그림", () => {
  test("글은 머리, 대분류, 이름, 한 줄, 출처뿐(사주, 생년월일 없음)", () => {
    expect(saveImageTexts({ header: "h", groupName: "g", name: "n", scene: "s", source: "o" })).toEqual(["h", "g", "n", "s", "o"]);
  });

  test("띄어쓰기로 나누고 두 줄까지, 긴 단어는 글자로", () => {
    const measure = (text: string) => text.length * 10;
    expect(wrapText(measure, "가나 다라 마바", 50, 2)).toEqual(["가나 다라", "마바"]);
    expect(wrapText(measure, "가나다라마바사아", 30, 2)).toEqual(["가나다", "라마바"]);
    expect(wrapText(measure, "가 나 다 라 마 바 사 아 자 차", 30, 2)).toEqual(["가 나", "다 라"]);
  });
});
