import { describe, expect, test } from "vitest";
import { bonusHobby, judge, type ScoringModel } from "../src/index.ts";
import { MODEL } from "./model.ts";

describe("judge", () => {
  test("답만: 대분류 점수가 높은 쪽, 그 안에서 거리가 가까운 취미", () => {
    // A 3, B 0. 같이 0, 나머지 0.5, 얻는 것 x 1번. a1 1.5, a2 2.5 + 1.5
    expect(judge(MODEL, [0, 0, 1], null)).toEqual({ resultId: "a1", answerOnlyId: "a1", lacking: null });
  });

  test("사주 기울기가 대분류를 뒤집음(동률은 대분류 순서)", () => {
    // A 1 + 1/2 × 2 = 2, B 2 + 0 = 2 → A. a2(수) 1.5 + 1.5 − 0.8 = 2.2 < a1 2.5
    expect(judge(MODEL, [1, 0, 1], "water")).toEqual({ resultId: "a2", answerOnlyId: "b1", lacking: "water" });
  });

  test("대분류는 그대로이고 취미 가점이 결과를 뒤집음", () => {
    // A 2 + 1 = 3, B 1 + 1/3 × 2. a1 3.0 − 0.8 = 2.2 < a2 2.5
    expect(judge(MODEL, [0, 1, 1], "wood")).toEqual({ resultId: "a1", answerOnlyId: "a2", lacking: "wood" });
  });

  test("가점이 거리 차이보다 작으면 못 뒤집음", () => {
    expect(judge(MODEL, [0, 0, 1], "water")).toEqual({ resultId: "a1", answerOnlyId: "a1", lacking: "water" });
  });

  test("거리 동률이면 결과 순서", () => {
    // B 안에서 b1과 b3가 같은 성향
    expect(judge(MODEL, [1, 0, 1], null).resultId).toBe("b1");
  });

  test("얻는 것 신호가 없어도 거리가 유한", () => {
    const model: ScoringModel = {
      ...MODEL,
      questions: MODEL.questions.map((question) => ({ choices: question.choices.map((choice) => ({ ...choice, gains: [] })) })),
    };
    expect(judge(model, [0, 0, 1], null).resultId).toBe("a1");
  });

  test("보정값: 대분류에서 빼고 취미 거리에 더함", () => {
    const groupBiased: ScoringModel = { ...MODEL, calibration: { groupBias: { A: 1.5 }, resultBias: {} } };
    expect(judge(groupBiased, [0, 1, 1], null).resultId).toBe("b2");
    const resultBiased: ScoringModel = { ...MODEL, calibration: { groupBias: {}, resultBias: { a1: 3 } } };
    expect(judge(resultBiased, [0, 0, 1], null).resultId).toBe("a2");
  });

  test.each([
    ["답 수가 모자람", [0, 0]],
    ["선택지 번호 밖", [0, 2, 0]],
    ["음수", [0, -1, 0]],
    ["정수 아님", [0, 0.5, 0]],
  ])("%s이면 throw", (_name, answers) => {
    expect(() => judge(MODEL, answers, null)).toThrow();
  });
});

describe("bonusHobby", () => {
  test("모자란 기운 취미 가운데 거리가 가까운 것, 동률이면 그 대분류 원점수가 높은 쪽", () => {
    // a1과 b3는 성향이 같음. A 3, B 0
    expect(bonusHobby(MODEL, [0, 0, 1], "wood", "a2")).toBe("a1");
    // A 1, B 2
    expect(bonusHobby(MODEL, [1, 0, 1], "wood", "a2")).toBe("b3");
  });

  test("대분류 원점수도 같으면 결과 순서", () => {
    // A 2, B 2
    expect(bonusHobby(MODEL, [1, 0, 0], "wood", "b1")).toBe("a1");
  });

  test("결과 자신은 뺌", () => {
    expect(bonusHobby(MODEL, [0, 0, 1], "wood", "a1")).toBe("b3");
  });

  test("보정값과 가점은 순서를 바꾸지 않음", () => {
    const biased: ScoringModel = { ...MODEL, calibration: { groupBias: { A: 10 }, resultBias: { a1: 100 } } };
    expect(bonusHobby(biased, [0, 0, 1], "wood", "a2")).toBe("a1");
  });

  test("후보가 없으면 null", () => {
    expect(bonusHobby(MODEL, [0, 0, 1], "water", "a2")).toBeNull();
    expect(bonusHobby(MODEL, [0, 0, 1], "earth", "a2")).toBeNull();
  });
});
