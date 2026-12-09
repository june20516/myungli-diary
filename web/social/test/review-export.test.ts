// 문장 검토 도구 내보내기(AQ2-WB3).
import { describe, expect, it } from "vitest";
import { parseItems, toJson, toMarkdown, type ReviewItem } from "../src/review/export.ts";

const ITEM: ReviewItem = {
  testId: "new-year-resolution-v2",
  key: "results[body-crew].name",
  state: "result-mine-birth",
  resultId: "body-crew",
  original: "10km 완주",
  kind: "edit",
  text: "첫 10km|완주\n둘째 줄",
  memo: "",
};

describe("내보내기", () => {
  it("Markdown 표는 머리 줄과 항목 줄, 칸 안 세로 막대와 줄바꿈을 바꿈", () => {
    expect(toMarkdown([ITEM]).split("\n")).toEqual([
      "| 테스트 | 원고 키 | 상태 | 결과 | 요청 | 원문 | 새 문장 | 메모 |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      "| new-year-resolution-v2 | `results[body-crew].name` | result-mine-birth | body-crew | 고침 | 10km 완주 | 첫 10km\\|완주<br>둘째 줄 |  |",
    ]);
  });

  it("JSON은 다시 읽으면 같은 항목", () => {
    expect(parseItems(toJson([ITEM]))).toEqual([ITEM]);
  });

  it("모양이 다른 저장값은 버림", () => {
    expect(parseItems(null)).toEqual([]);
    expect(parseItems("{")).toEqual([]);
    expect(parseItems(JSON.stringify([{ ...ITEM, kind: "other" }, ITEM]))).toEqual([ITEM]);
  });
});
