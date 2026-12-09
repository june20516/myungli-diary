// 공유 시트에 넘길 값(AQ2-WB2): v1은 글과 주소를 따로, v2는 "글 주소" 한 덩어리로.
import { describe, expect, it } from "vitest";
import { sharePayload } from "../src/scripts/share.ts";

const URL = "https://social.myungli-diary.app/test/new-year-hobby-v2/result/hiking/?s=1";

describe("sharePayload", () => {
  it("separate(v1)는 text와 url을 따로 넘김", () => {
    expect(sharePayload(URL, "글", "separate")).toEqual({ text: "글", url: URL });
  });

  it("oneText(v2)는 글과 주소를 공백 하나로 이어 text 하나로 넘기고 url은 넘기지 않음", () => {
    expect(sharePayload(URL, "글", "oneText")).toEqual({ text: `글 ${URL}` });
  });

  it("글이 없으면 모양과 상관없이 주소만", () => {
    expect(sharePayload(URL, undefined, "oneText")).toEqual({ url: URL });
    expect(sharePayload(URL, undefined, "separate")).toEqual({ url: URL });
  });
});
