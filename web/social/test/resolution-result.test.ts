import { describe, expect, test } from "vitest";
import type { GoalCase, GoalJudgement } from "@myungli/quiz";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { MODEL } from "../src/tests/new-year-resolution/model.ts";
import { resolutionResultData } from "../src/tests/new-year-resolution/page-data.ts";
import { alignToPage, judgementForPage, resolutionView, type ViewContent } from "../src/tests/new-year-resolution/view.ts";

const content = loadNewYearResolution();
/** v1 화면 계산 입력(구체 목표 없음). */
const v1: ViewContent = { ...content, layout: "v1", goals: {} };
const name = (id: string): string => content.targets.find((target) => target.id === id)?.name ?? "";

/** 판정 결과를 손으로 만듭니다(점수는 막대 확인용). */
function judgement(goalCase: GoalCase, main: string, side: string | null, mine: string, luck: string | null): GoalJudgement {
  const targetScores = Object.fromEntries(MODEL.targets.map((target, index) => [target, index / 10]));
  return { resultId: `${main}-routine`, way: "routine", main, side, mine, luck, goalCase, targetScores, wayScores: {} };
}

describe("resolutionView v2(AQ2 F4 (3), F6)", () => {
  const data = resolutionResultData("body-crew", "new-year-resolution-v2");
  const goalOf = (target: string) => data.goals[target];

  test("카드마다 구체 목표(그 대상 x 이 결과 방식의 결과 이름과 주소), 같이 하기 줄 없음", () => {
    const view = resolutionView({ ...judgement("answer", "body", "money", "body", "money"), way: "crew", resultId: "body-crew" }, data);
    expect(view.weaveLine).toBeNull();
    expect(view.goals.kind === "pair" && [view.goals.first.goal, view.goals.second.goal]).toEqual([goalOf("body"), goalOf("money")]);
    expect(goalOf("money")?.path).toBe("/test/new-year-resolution-v2/result/money-crew/");
  });

  test("일치 카드의 구체 목표는 이 결과", () => {
    const view = resolutionView({ ...judgement("match", "body", null, "body", "body"), way: "crew", resultId: "body-crew" }, data);
    expect(view.goals.kind === "match" && view.goals.goal?.name).toBe(data.page.name);
  });

  test("v2 데이터에는 같이 하기 줄과 근거 답 문항이 없음", () => {
    expect(data.weave).toEqual({});
    expect(data.questions).toEqual({});
  });
});

describe("resolutionView", () => {
  test("match: 원픽 카드 하나와 축하 줄, 같이 하기 없음, 막대 하나(이름 줄과 가점 없음)", () => {
    const view = resolutionView(judgement("match", "work", null, "work", "work"), v1);
    expect(view.goals).toEqual({ kind: "match", target: { id: "work", name: "성취" }, goal: null, line: content.match.work });
    expect(view.weaveLine).toBeNull();
    expect(view.whyLine).toBe(content.why.match.replace("{goal:으로}", "성취로"));
    expect(view.bars).toEqual([{ target: { id: "work", name: "성취" }, who: null, answer: 0.2, bonus: 0 }]);
  });

  test("answer: 2위 카드에 사주 표시, 갈린 이유는 why.answer", () => {
    const view = resolutionView(judgement("answer", "body", "money", "body", "money"), v1);
    expect(view.goals).toEqual({ kind: "pair", first: { target: { id: "body", name: "건강" }, goal: null, luck: false }, second: { target: { id: "money", name: "재력" }, goal: null, luck: true } });
    expect(view.weaveLine).toBe(content.weave["body|money"]);
    expect(view.whyLine).toBe(content.why.answer.replace("{answer:으로}", "건강으로").replace("{luck:도}", "재력도"));
    expect(view.bars).toEqual([
      { target: { id: "body", name: "건강" }, who: "answer", answer: 0, bonus: 0 },
      { target: { id: "money", name: "재력" }, who: "luck", answer: 0.1, bonus: MODEL.luckBonus },
    ]);
  });

  test("luck: 1위 카드에 사주 표시, 갈린 이유는 why.luck, 막대는 응답 쪽이 위", () => {
    const view = resolutionView(judgement("luck", "work", "study", "study", "work"), v1);
    expect(view.goals).toEqual({ kind: "pair", first: { target: { id: "work", name: "성취" }, goal: null, luck: true }, second: { target: { id: "study", name: "성장" }, goal: null, luck: false } });
    expect(view.weaveLine).toBe(content.weave["work|study"]);
    expect(view.whyLine).toBe(content.why.luck.replace("{answer:에}", "성장에").replace("{luck:으로}", "성취로"));
    expect(view.bars.map((bar) => [bar.target.id, bar.who, bar.bonus])).toEqual([
      ["study", "answer", 0],
      ["work", "luck", MODEL.luckBonus],
    ]);
  });

  test("none: 사주 표시 없음, 갈린 이유와 막대 없음, 같이 하기는 1위 main 2위 side 줄", () => {
    const view = resolutionView(judgement("none", "travel", "people", "travel", null), v1);
    expect(view.goals).toEqual({ kind: "pair", first: { target: { id: "travel", name: "여행" }, goal: null, luck: false }, second: { target: { id: "people", name: "관계" }, goal: null, luck: false } });
    expect(view.weaveLine).toBe(content.weave["travel|people"]);
    expect(view.whyLine).toBeNull();
    expect(view.bars).toEqual([]);
  });

  test("ㄹ 받침은 로(성취로), 받침 없으면 로, 받침 있으면 으로(건강으로)", () => {
    expect(resolutionView(judgement("match", "work", null, "work", "work"), v1).whyLine).toContain("성취로");
    expect(resolutionView(judgement("match", "body", null, "body", "body"), v1).whyLine).toContain("건강으로");
    expect(resolutionView(judgement("match", "travel", null, "travel", "travel"), v1).whyLine).toContain(`${name("travel")}으로`);
  });

  test("모든 경우의 화면 글에 D93 문자와 '결심'이 없음", () => {
    const targets = MODEL.targets;
    const lines = targets.flatMap((main) =>
      targets
        .filter((side) => side !== main)
        .flatMap((side) => [
          resolutionView(judgement("answer", main, side, main, side), v1),
          resolutionView(judgement("luck", main, side, side, main), v1),
          resolutionView(judgement("match", main, null, main, main), v1),
        ])
        .flatMap((view) => [view.weaveLine, view.whyLine, view.goals.kind === "match" ? view.goals.line : null]),
    );
    for (const line of lines.filter((value): value is string => value !== null)) {
      expect(line).not.toMatch(/[—–·]|결심|\{/);
    }
  });
});

describe("alignToPage(새로 고침: 메모리에 생년월일 없이 탭 기록 답만)", () => {
  test("답만의 1위가 페이지 대상과 같으면 그대로", () => {
    const base = judgement("none", "body", "money", "body", null);
    expect(alignToPage(base, "body")).toBe(base);
  });

  test("페이지 대상(사주가 주였던 결과)이 1위, 답 1위가 2위로 내려가고 결과 id는 페이지와 같음", () => {
    const aligned = alignToPage(judgement("none", "body", "money", "body", null), "work");
    expect([aligned.main, aligned.side, aligned.resultId, aligned.goalCase]).toEqual(["work", "body", "work-routine", "none"]);
  });

  test("생년월일이 있는 판정은 건드리지 않음", () => {
    const withBirth = judgement("luck", "work", "body", "body", "work");
    expect(alignToPage(withBirth, "body")).toBe(withBirth);
  });
});

describe("judgementForPage(이 페이지 결과로 볼 판정, 아니면 기본 상태)", () => {
  test("답만의 1위를 페이지 대상으로 맞춘 결과 id가 페이지와 같으면 맞춘 판정", () => {
    const aligned = judgementForPage(judgement("none", "body", "money", "body", null), { id: "work-routine", target: "work" });
    expect([aligned?.main, aligned?.side, aligned?.resultId]).toEqual(["work", "body", "work-routine"]);
  });

  test("방식이 페이지와 다르면(조작된 탭 기록) null", () => {
    expect(judgementForPage(judgement("none", "body", "money", "body", null), { id: "body-crew", target: "body" })).toBeNull();
  });

  test("생년월일로 다시 판정한 결과 id가 페이지와 다르면 null", () => {
    expect(judgementForPage(judgement("luck", "work", "body", "body", "work"), { id: "body-routine", target: "body" })).toBeNull();
  });
});
