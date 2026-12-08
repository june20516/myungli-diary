import type { Element } from "@myungli/saju";

/** 취미 성향 네 축(0~1). 같이, 밖, 비용, 준비. */
export const AXES = ["together", "outdoor", "cost", "prep"] as const;
export type Axis = (typeof AXES)[number];

/** 선택지 하나가 주는 대분류 점수와 축 신호. `gains`는 얻는 것 신호(고른 횟수에 더함). */
export interface ChoiceMapping {
  readonly groups: Readonly<Partial<Record<string, number>>>;
  readonly axes: Readonly<Partial<Record<Axis, number>>>;
  readonly gains: readonly string[];
}

export interface QuestionMapping {
  readonly choices: readonly ChoiceMapping[];
}

export interface ResultProfile {
  readonly id: string;
  readonly group: string;
  readonly axes: Readonly<Record<Axis, number>>;
  readonly gain: string;
  readonly element: Element;
}

export interface Calibration {
  /** 대분류 점수에서 뺍니다. */
  readonly groupBias: Readonly<Record<string, number>>;
  /** 취미 거리에 더합니다. */
  readonly resultBias: Readonly<Record<string, number>>;
}

export interface ScoringModel {
  /** 대분류 순서(동률이면 앞). */
  readonly groups: readonly string[];
  readonly questions: readonly QuestionMapping[];
  /** 결과 순서(동률이면 앞). */
  readonly results: readonly ResultProfile[];
  /** 거리의 얻는 것 항 무게. */
  readonly gainWeight: number;
  /** 사주 기울기: 대분류 가점, 취미 가점. */
  readonly sajuBonus: { readonly group: number; readonly result: number };
  readonly calibration: Calibration;
}

export interface Judgement {
  /** 사주를 섞은 결과(생년월일이 없으면 답만의 결과와 같음). */
  readonly resultId: string;
  /** 답만으로 낸 결과. */
  readonly answerOnlyId: string;
  /** 모자란 기운(생년월일이 없으면 null). */
  readonly lacking: Element | null;
}
