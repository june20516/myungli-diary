// 문장 검토 도구 상태 만들기(AQ2-WB3): 찾은 답과 생년월일을 실제 판정에 넣으면 그 결과와 경우가 나옴.
import { describe, expect, it } from "vitest";
import { judge, judgeGoal } from "@myungli/quiz";
import { weakestElement } from "@myungli/saju";
import { readBirth } from "../src/scripts/birth.ts";
import { defaultFriend, planFlow, reviewStates, stepFriend } from "../src/review/plan.ts";
import { yearLuck } from "../src/tests/new-year-resolution/luck.ts";
import { hobbyModel } from "../src/tests/new-year-hobby/variants.ts";
import { resolutionModel } from "../src/tests/new-year-resolution/variants.ts";
import { TARGETS, WAYS } from "../src/tests/new-year-resolution/mapping.ts";

const RESOLUTION_IDS = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));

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

describe("모든 결과에 상태를 만들 답이 있음(AQ6 E3)", () => {
  it.each([
    { testId: "new-year-resolution-v2", ids: RESOLUTION_IDS, cases: ["none", "birth"] },
    { testId: "new-year-hobby-v2", ids: hobbyModel("new-year-hobby-v2").results.map((result) => result.id), cases: ["none", "birth"] },
  ] as const)("$testId", ({ testId, ids, cases }) => {
    const missing = ids.flatMap((id) => cases.filter((birthCase) => planFlow(testId, id, birthCase) === null).map((birthCase) => `${id} ${birthCase}`));
    expect(missing).toEqual([]);
  });
});

describe("상태 목록(E12)", () => {
  it("상태 id가 겹치지 않고 문항 수만큼 문항 상태가 있음", () => {
    for (const testId of ["new-year-resolution-v2", "new-year-hobby-v2"] as const) {
      const states = reviewStates(testId, 12);
      expect(new Set(states.map((state) => state.id)).size).toBe(states.length);
      expect(states.filter((state) => state.kind === "question")).toHaveLength(12);
      expect(states.map((state) => state.id)).toEqual(expect.arrayContaining(["start", "birth", "result-default", "result-shared", "result-mine"]));
    }
  });
});

describe("친구 링크 상태의 친구 결과", () => {
  const ids = ["hiking", "camping", "travel"];

  it("기본은 내 결과와 다른 첫 결과, 결과가 하나뿐이면 같은 결과", () => {
    expect(defaultFriend(ids, "hiking")).toBe("camping");
    expect(defaultFriend(ids, "camping")).toBe("hiking");
    expect(defaultFriend(["hiking"], "hiking")).toBe("hiking");
  });

  it("이전, 다음은 한 칸씩 돌고 내 결과와 같은 결과도 지남", () => {
    expect(stepFriend(ids, "camping", -1)).toBe("hiking");
    expect(stepFriend(ids, "camping", 1)).toBe("travel");
    expect(stepFriend(ids, "travel", 1)).toBe("hiking");
    expect(stepFriend(ids, "hiking", -1)).toBe("travel");
    expect(stepFriend(ids, "unknown", 1)).toBe("hiking");
  });
});
