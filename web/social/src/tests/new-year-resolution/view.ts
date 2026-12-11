// 판정 결과를 결과지 칸(3 추천 목표, 4 같이 하기, 7 막대와 갈린 이유)으로 바꿉니다(메모 3절, 4절, design 신년 목표 명세 "결과지").
// 브라우저와 단위 테스트가 함께 씁니다(Node API 없음). 문장은 모두 writing 생성물이고 조사만 채웁니다.
import type { GoalJudgement } from "@myungli/quiz";
import { fillCopyParts, joinCopyParts, type CopyPart } from "../../text/josa.ts";
import type { ResolutionResultData } from "./client-data.ts";
import { MODEL } from "./model.ts";

export type ViewContent = Pick<ResolutionResultData, "layout" | "targets" | "goals" | "weave" | "match" | "why">;

export interface TargetView {
  readonly id: string;
  /** 화면 이름(건강, 재력 등). */
  readonly name: string;
}

/** 카드의 구체 목표(v2): 그 대상 x 이 결과 방식의 결과 이름과 주소. v1은 null. */
export interface GoalNameView {
  readonly name: string;
  readonly path: string;
}

export interface GoalCardView {
  readonly target: TargetView;
  readonly goal: GoalNameView | null;
  /** 사주가 추천한 목표면 도장. */
  readonly luck: boolean;
}

export type GoalsView =
  /** 응답과 사주가 같은 목표: 원픽 카드 하나와 축하 줄. */
  | { readonly kind: "match"; readonly target: TargetView; readonly goal: GoalNameView | null; readonly line: string }
  /** 1위(결과 id의 대상)와 2위 카드. */
  | { readonly kind: "pair"; readonly first: GoalCardView; readonly second: GoalCardView };

export interface BarView {
  readonly target: TargetView;
  /** 막대 이름 아래 줄(내 응답, 내 사주). 일치면 null. */
  readonly who: "answer" | "luck" | null;
  /** 응답 점수(최대 점수로 나눈 값, 0~1). */
  readonly answer: number;
  /** 사주 가점(운 대상만). */
  readonly bonus: number;
}

export interface ResolutionView {
  readonly goals: GoalsView;
  /** 같이 하기 줄(1위 main, 2위 side). 일치와 v2(칸 없음)면 null. */
  readonly weaveLine: string | null;
  /** 갈린 이유. 생년월일이 없으면 null. */
  readonly whyLine: string | null;
  /** 이유 문장 조각(v2는 대상 이름과 바로 뒤 조사를 알약 묶음으로 그림, design 신년 목표 README "AQ6 고침"). */
  readonly whyParts: readonly CopyPart[] | null;
  /** 점수 막대. 생년월일이 없으면 빈 배열. */
  readonly bars: readonly BarView[];
}

function targetView(content: ViewContent, id: string): TargetView {
  const target = content.targets.find((entry) => entry.id === id);
  if (!target) throw new Error(`모르는 대상 ${id}`);
  return { id, name: target.name };
}

function weaveLine(content: ViewContent, main: string, side: string): string {
  const line = content.weave[`${main}|${side}`];
  if (line === undefined) throw new Error(`같이 하기 줄이 없음: ${main}|${side}`);
  return line;
}

function required<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`${what}이 없음`);
  return value;
}

function whyOf(template: string, values: Readonly<Record<string, string>>): Pick<ResolutionView, "whyLine" | "whyParts"> {
  const whyParts = fillCopyParts(template, values);
  return { whyLine: joinCopyParts(whyParts), whyParts };
}

export function resolutionView(judgement: GoalJudgement, content: ViewContent): ResolutionView {
  const { goalCase, main, mine } = judgement;
  const target = (id: string): TargetView => targetView(content, id);
  const score = (id: string): number => judgement.targetScores[id] ?? 0;
  const goal = (id: string): GoalNameView | null => content.goals[id] ?? null;
  const weave = (side: string): string | null => (content.layout === "v1" ? weaveLine(content, main, side) : null);
  if (goalCase === "match") {
    const line = content.match[main];
    if (line === undefined) throw new Error(`축하 줄이 없음: ${main}`);
    return {
      goals: { kind: "match", target: target(main), goal: goal(main), line },
      weaveLine: null,
      ...whyOf(content.why.match, { goal: target(main).name }),
      bars: [{ target: target(main), who: null, answer: score(main), bonus: 0 }],
    };
  }
  const side = required(judgement.side, "2위 목표");
  const luck = goalCase === "none" ? null : required(judgement.luck, "운 대상");
  const card = (id: string): GoalCardView => ({ target: target(id), goal: goal(id), luck: id === luck });
  const goals: GoalsView = { kind: "pair", first: card(main), second: card(side) };
  if (luck === null) return { goals, weaveLine: weave(side), whyLine: null, whyParts: null, bars: [] };
  return {
    goals,
    weaveLine: weave(side),
    ...whyOf(goalCase === "answer" ? content.why.answer : content.why.luck, { answer: target(mine).name, luck: target(luck).name }),
    // 막대는 늘 응답 1위가 위, 사주 대상이 아래(design 시안 b1.html 두 경우 모두)
    bars: [
      { target: target(mine), who: "answer", answer: score(mine), bonus: 0 },
      { target: target(luck), who: "luck", answer: score(luck), bonus: MODEL.luckBonus },
    ],
  };
}

/**
 * 새로 고침처럼 생년월일 없이 탭 기록의 답만으로 다시 판정했을 때, 페이지 결과(사주가 주였을 수 있음)와 1위를 맞춥니다.
 * 답만의 1위가 페이지 대상과 다르면 페이지 대상을 1위로, 답 1위를 2위로 둡니다(카드 첫 장은 늘 결과 id의 대상, design 명세 3칸).
 * 사주 표시는 하지 않습니다(메모리에 생년월일이 없어 사주 칸은 잠김).
 */
export function alignToPage(judgement: GoalJudgement, pageTarget: string): GoalJudgement {
  if (judgement.goalCase !== "none" || judgement.main === pageTarget) return judgement;
  return { ...judgement, main: pageTarget, side: judgement.main, resultId: `${pageTarget}-${judgement.way}` };
}

/**
 * 이 결과 페이지의 내 결과로 볼 판정. 페이지 대상에 맞춘 뒤에도 결과 id가 페이지와 다르면(탭 기록 조작 등) null이고, 화면은 기본 상태로 둡니다.
 */
export function judgementForPage(judgement: GoalJudgement, page: { readonly id: string; readonly target: string }): GoalJudgement | null {
  const aligned = alignToPage(judgement, page.target);
  return aligned.resultId === page.id ? aligned : null;
}
