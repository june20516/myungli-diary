// 문장 검토 도구 상태 만들기(AQ2-WB3): 찾은 답과 생년월일을 실제 판정에 넣으면 그 결과와 경우가 나옴.
import { describe, expect, it } from "vitest";
import { judge, judgeGoal } from "@myungli/quiz";
import { weakestElement } from "@myungli/saju";
import { readBirth } from "../src/scripts/birth.ts";
import { planFlow } from "../src/review/plan.ts";
import { yearLuck } from "../src/tests/new-year-resolution/luck.ts";
import { hobbyModel } from "../src/tests/new-year-hobby/variants.ts";
import { resolutionModel } from "../src/tests/new-year-resolution/variants.ts";

const chartOf = (date: string) => {
  const reading = readBirth({ date, calendar: "solar", isLeapMonth: false, time: "", timeUnknown: true });
  if (reading.kind !== "ok") throw new Error(date);
  return reading.chart;
};

describe("신년 목표 v2", () => {
  const model = resolutionModel("new-year-resolution-v2");
  it.each(["none", "answer", "luck", "match"] as const)("%s", (birthCase) => {
    const plan = planFlow("new-year-resolution-v2", "body-crew", birthCase);
    expect(plan).not.toBeNull();
    if (!plan) return;
    const luck = plan.birthDate === null ? null : yearLuck(chartOf(plan.birthDate).dayStem).targets;
    expect(luck === null).toBe(birthCase === "none");
    const judgement = judgeGoal(model, plan.answers, luck);
    expect(judgement.resultId).toBe("body-crew");
    if (birthCase !== "none") expect(judgement.goalCase).toBe(birthCase);
  });
});

describe("신년 취미 v2", () => {
  const model = hobbyModel("new-year-hobby-v2");
  it.each(["none", "birth"] as const)("%s", (birthCase) => {
    const plan = planFlow("new-year-hobby-v2", "hiking", birthCase);
    expect(plan).not.toBeNull();
    if (!plan) return;
    const lacking = plan.birthDate === null ? null : weakestElement(chartOf(plan.birthDate).elements);
    expect(lacking === null).toBe(birthCase === "none");
    expect(judge(model, plan.answers, lacking).resultId).toBe("hiking");
  });
});
