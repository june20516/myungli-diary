// 신년 목표 화면 진행의 순수 부분: 판정 연결(생년월일 → 올해 운 대상)과 진행 칸 규칙(테스트 공용).
import { describe, expect, it } from "vitest";
import { computeChart } from "@myungli/saju";
import { judgeGoal } from "@myungli/self-test";
import { canJumpTo, firstUnanswered } from "../src/scripts/quiz-flow.ts";
import { judgeResolution } from "../src/tests/new-year-resolution/judge.ts";
import { yearLuck } from "../src/tests/new-year-resolution/luck.ts";
import { MODEL } from "../src/tests/new-year-resolution/model.ts";

const ANSWERS = MODEL.questions.map((choices, index) => index % choices.length);

describe("judgeResolution", () => {
  it("생년월일이 없으면 운 대상 없이 판정(none)", () => {
    const judgement = judgeResolution(ANSWERS, null);
    expect(judgement).toEqual(judgeGoal(MODEL, ANSWERS, null));
    expect(judgement.goalCase).toBe("none");
  });

  it("생년월일이 있으면 일간의 올해 운 대상 둘을 넘김", () => {
    const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
    if (!chart.ok) throw new Error(chart.error);
    const judgement = judgeResolution(ANSWERS, chart.chart);
    expect(judgement).toEqual(judgeGoal(MODEL, ANSWERS, yearLuck(chart.chart.dayStem).targets));
    expect(judgement.luck).not.toBeNull();
  });
});

describe("진행 칸 규칙", () => {
  it("돌아오면 안 한 첫 문항, 모두 답했으면 마지막 문항", () => {
    expect(firstUnanswered(0, 20)).toBe(0);
    expect(firstUnanswered(7, 20)).toBe(7);
    expect(firstUnanswered(20, 20)).toBe(19);
  });

  it("답한 문항과 그다음 안 한 문항까지만 옮겨 감", () => {
    expect(canJumpTo(3, 3)).toBe(true);
    expect(canJumpTo(0, 3)).toBe(true);
    expect(canJumpTo(4, 3)).toBe(false);
  });
});
