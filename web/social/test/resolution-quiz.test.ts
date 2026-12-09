// 신년 목표 화면 진행의 순수 부분: 판정 연결(생년월일 → 올해 운 대상)과 진행 칸 규칙(테스트 공용).
import { describe, expect, it } from "vitest";
import { computeChart } from "@myungli/saju";
import { judgeGoal } from "@myungli/quiz";
import { canJumpTo, canOpenBirth, firstUnanswered, rovingTarget } from "../src/scripts/quiz-flow.ts";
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

  it("생년월일 장이 처음이면 언제든, 마지막이면 모두 답한 뒤에만 열림(AQ2 F1)", () => {
    expect(canOpenBirth("first", 0, 12)).toBe(true);
    expect(canOpenBirth("last", 11, 12)).toBe(false);
    expect(canOpenBirth("last", 12, 12)).toBe(true);
  });
});

describe("선택지 화살표 이동", () => {
  it("아래, 오른쪽은 다음, 위, 왼쪽은 앞, 끝에서 처음으로 돌아감", () => {
    expect(rovingTarget("ArrowDown", 0, 5)).toBe(1);
    expect(rovingTarget("ArrowRight", 4, 5)).toBe(0);
    expect(rovingTarget("ArrowUp", 0, 5)).toBe(4);
    expect(rovingTarget("ArrowLeft", 3, 5)).toBe(2);
  });

  it("Home, End는 처음과 끝, 다른 키는 null", () => {
    expect(rovingTarget("Home", 3, 5)).toBe(0);
    expect(rovingTarget("End", 0, 5)).toBe(4);
    expect(rovingTarget("Enter", 0, 5)).toBeNull();
  });
});
