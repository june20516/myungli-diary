// 문장 검토 도구 상태 만들기(AQ2-WB3): 결과 하나와 상태를 주면, 그 결과가 나오는 답과 생년월일을 판정 함수로 찾습니다.
// 내 결과, 생년월일 있음, 일치는 페이지 메모리에만 생기므로 도구가 이 값으로 실제 흐름을 탑니다. 브라우저에서도 씁니다.
import { computeChart, STEMS, weakestElement, type Element, type Stem } from "@myungli/saju";
import { judge, judgeGoal, mulberry32, type GoalCase } from "@myungli/quiz";
import { yearLuck } from "../tests/new-year-resolution/luck.ts";
import { hobbyModel, TEST_ID_V2 as HOBBY_V2 } from "../tests/new-year-hobby/variants.ts";
import { resolutionModel, TEST_ID_V2 as RESOLUTION_V2 } from "../tests/new-year-resolution/variants.ts";

export const REVIEW_TEST_IDS = [RESOLUTION_V2, HOBBY_V2] as const;
export type ReviewTestId = (typeof REVIEW_TEST_IDS)[number];

export function isReviewTestId(value: string | undefined): value is ReviewTestId {
  return (REVIEW_TEST_IDS as readonly (string | undefined)[]).includes(value);
}

/** 결과지에서 흐름을 거쳐 만드는 상태. none: 생년월일 없이, 그 밖은 생년월일을 넣고 그 판정 경우가 나오게. */
export type BirthCase = "none" | "birth" | Exclude<GoalCase, "none">;

export interface FlowPlan {
  /** 문항마다 고를 선택지 번호(0부터). */
  readonly answers: readonly number[];
  /** 생년월일 칸에 넣을 글(양력, 시각 모름). 없으면 건너뛰기. */
  readonly birthDate: string | null;
}

/** 1990년 1월부터 날마다 차례로 보며 조건에 맞는 첫 생년월일(양력, 시각 모름). */
function findBirth(accept: (dayStem: Stem, weakest: Element) => boolean): string | null {
  const start = Date.UTC(1990, 0, 1);
  for (let offset = 0; offset < 400; offset += 1) {
    const day = new Date(start + offset * 86_400_000);
    const input = { calendar: "solar" as const, year: day.getUTCFullYear(), month: day.getUTCMonth() + 1, day: day.getUTCDate(), isLeapMonth: false, time: null };
    const result = computeChart(input);
    if (result.ok && accept(result.chart.dayStem, weakestElement(result.chart.elements))) {
      return `${input.year}.${String(input.month).padStart(2, "0")}.${String(input.day).padStart(2, "0")}`;
    }
  }
  return null;
}

/** 일간마다 생년월일 하나(신년 목표 운 대상은 일간으로 정해짐). */
const birthByStem = (): ReadonlyMap<Stem, string> =>
  new Map(STEMS.flatMap((stem) => {
    const date = findBirth((dayStem) => dayStem === stem);
    return date === null ? [] : [[stem, date] as const];
  }));

/** 모자란 기운마다 생년월일 하나(신년 취미 사주 가점은 모자란 기운으로 정해짐). */
const birthByWeakest = (elements: readonly Element[]): ReadonlyMap<Element, string> =>
  new Map(elements.flatMap((element) => {
    const date = findBirth((_, weakest) => weakest === element);
    return date === null ? [] : [[element, date] as const];
  }));

const TRIES = 200_000;

/**
 * 결과 id와 상태에 맞는 답과 생년월일. 시도 안에 못 찾으면 null(그 결과로는 드문 경우).
 * 신년 목표: none은 생년월일 없이, match, answer, luck은 그 판정 경우로, birth는 경우 상관없이 생년월일을 넣고.
 * 신년 취미: none은 생년월일 없이, 그 밖은 생년월일을 넣고(경우 구분 없음).
 */
export function planFlow(testId: ReviewTestId, resultId: string, birthCase: BirthCase, seed = 1): FlowPlan | null {
  const random = mulberry32(seed);
  if (testId === RESOLUTION_V2) {
    const model = resolutionModel(testId);
    const births = [...birthByStem()];
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      const answers = model.questions.map((question) => Math.floor(random() * question.length));
      if (birthCase === "none") {
        if (judgeGoal(model, answers, null).resultId === resultId) return { answers, birthDate: null };
        continue;
      }
      for (const [stem, date] of births) {
        const judgement = judgeGoal(model, answers, yearLuck(stem).targets);
        if (judgement.resultId === resultId && (birthCase === "birth" || judgement.goalCase === birthCase)) return { answers, birthDate: date };
      }
    }
    return null;
  }
  const model = hobbyModel(testId);
  const elements = [...new Set(model.results.map((result) => result.element))];
  const births = [...birthByWeakest(elements)];
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const answers = model.questions.map((question) => Math.floor(random() * question.choices.length));
    if (birthCase === "none") {
      if (judge(model, answers, null).resultId === resultId) return { answers, birthDate: null };
      continue;
    }
    for (const [element, date] of births) {
      if (judge(model, answers, element).resultId === resultId) return { answers, birthDate: date };
    }
  }
  return null;
}

/** 검토할 화면 상태. 문항 번호는 0부터. */
export type ReviewState =
  | { readonly id: string; readonly label: string; readonly kind: "start" }
  | { readonly id: string; readonly label: string; readonly kind: "question"; readonly index: number }
  | { readonly id: string; readonly label: string; readonly kind: "birth" }
  | { readonly id: string; readonly label: string; readonly kind: "result"; readonly shared: boolean }
  | { readonly id: string; readonly label: string; readonly kind: "flow"; readonly birthCase: BirthCase; readonly friend: boolean };

/** 테스트마다 E12 상태 목록: 시작, 문항, 생년월일 장, 결과지 기본, 친구가 보냄, 내 결과(생년월일 없음과 있음, 신년 목표는 판정 경우별, 신년 취미는 친구 링크로 온 경우). */
export function reviewStates(testId: ReviewTestId, questionCount: number): readonly ReviewState[] {
  const questions: ReviewState[] = Array.from({ length: questionCount }, (_, index) => ({ id: `q${index + 1}`, label: `문항 ${index + 1}`, kind: "question", index }));
  const common: ReviewState[] = [
    { id: "start", label: "시작", kind: "start" },
    ...questions,
    { id: "birth", label: "생년월일 장", kind: "birth" },
    { id: "result-default", label: "결과지 기본(주소로 바로)", kind: "result", shared: false },
    { id: "result-shared", label: "결과지 친구가 보냄", kind: "result", shared: true },
    { id: "result-mine", label: "내 결과, 생년월일 없음", kind: "flow", birthCase: "none", friend: false },
  ];
  if (testId === RESOLUTION_V2) {
    return [
      ...common,
      { id: "result-mine-answer", label: "내 결과, 생년월일 있음(답이 주)", kind: "flow", birthCase: "answer", friend: false },
      { id: "result-mine-luck", label: "내 결과, 생년월일 있음(운이 주)", kind: "flow", birthCase: "luck", friend: false },
      { id: "result-mine-match", label: "내 결과, 생년월일 있음(일치)", kind: "flow", birthCase: "match", friend: false },
    ];
  }
  return [
    ...common,
    { id: "result-mine-birth", label: "내 결과, 생년월일 있음", kind: "flow", birthCase: "birth", friend: false },
    { id: "result-mine-friend", label: "내 결과, 친구 링크로 와서 풂", kind: "flow", birthCase: "none", friend: true },
  ];
}

/** 친구 링크 상태의 기본 친구 결과: 내 결과와 다른 첫 결과(결과가 하나뿐이면 같은 결과). */
export function defaultFriend(resultIds: readonly string[], resultId: string): string {
  return resultIds.find((id) => id !== resultId) ?? resultId;
}

/** 친구 결과를 목록에서 한 칸 옮깁니다(끝에서 처음으로, 처음에서 끝으로 돎). 목록에 없으면 첫 결과. */
export function stepFriend(resultIds: readonly string[], current: string, step: 1 | -1): string {
  const index = resultIds.indexOf(current);
  if (index === -1) return resultIds[0] ?? current;
  return resultIds[(index + step + resultIds.length) % resultIds.length] ?? current;
}
