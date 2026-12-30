// 틀(frame.ts)과 앱(app/main.tsx)이 함께 쓰는 것. 둘은 같은 주소라 localStorage를 나눕니다.
import { STORY_MODE, type StoryMode } from "../src/story/mode.ts";
import { REPORT_LABELS, type ReportKind } from "./report-kinds.ts";
import { memoryState, type FakeState, type Scenario } from "../src/toss/fake.ts";

const SCENARIO_KEY = "toss-preview-scenario";
export const STATE_KEY = "toss-preview-state";
const BUYER_KEY = "toss-preview-buyer";
export const OUTCOME_KEY = "toss-preview-outcome";
export const SERVER_KEY = "toss-preview-server";
export const STORY_KEY = "toss-preview-story";
export const REPORT_KEY = "toss-preview-report";

/** 앱이 틀에 보내는 말: 공유한 글. */
export interface SharedMessage { readonly shared: string }

/** 앱이 틀에 보내는 말: 미니앱이 닫힘. */
export const CLOSED_MESSAGE = "toss-preview-closed";

export const SCENARIOS: Readonly<Record<Scenario, string>> = {
  success: "성공",
  canceled: "사용자가 취소",
  pending: "승인 대기",
  "not-granted": "결제됐지만 지급 안 됨",
  "store-verification": "스토어 확인 실패",
  "unsupported-environment": "살 수 없는 기기나 계정",
  unknown: "모르는 오류",
  "closed-before-grant": "결제 뒤 지급 전에 꺼짐",
  "closed-after-grant": "지급 뒤 리포트 전에 꺼짐",
  "old-app": "오래된 토스 앱",
  "no-price": "가격을 못 받음",
};

export function readScenario(): Scenario {
  const saved = localStorage.getItem(SCENARIO_KEY);
  return saved !== null && Object.hasOwn(SCENARIOS, saved) ? (saved as Scenario) : "success";
}

export function saveScenario(scenario: string): void {
  localStorage.setItem(SCENARIO_KEY, scenario);
}

/** 앱을 다시 열어도 남는 가짜 토스의 주문과 기기 저장소. */
export const browserState = {
  read(): FakeState {
    const saved = localStorage.getItem(STATE_KEY);
    return saved === null ? memoryState().read() : (JSON.parse(saved) as FakeState);
  },
  write(state: FakeState): void { localStorage.setItem(STATE_KEY, JSON.stringify(state)); },
};

/** 답하는 server. staging 말고는 상황을 정해 둔 가짜입니다. */
export const OUTCOMES = { staging: "진짜 staging server", ready: "리포트 완성", failed: "리포트를 만들지 못함", slow: "오래 걸림", offline: "연결 끊김", error: "server 오류" } as const;
export type Outcome = keyof typeof OUTCOMES;

export function readOutcome(): Outcome {
  const saved = localStorage.getItem(OUTCOME_KEY);
  return saved !== null && Object.hasOwn(OUTCOMES, saved) ? (saved as Outcome) : "staging";
}

export function saveOutcome(outcome: string): void {
  localStorage.setItem(OUTCOME_KEY, outcome);
}

export const STORIES: Readonly<Record<StoryMode, string>> = { off: "끔", moving: "움직이는 그림", still: "멈춘 그림" };

export function readStory(): StoryMode {
  const saved = localStorage.getItem(STORY_KEY);
  return saved !== null && Object.hasOwn(STORIES, saved) ? (saved as StoryMode) : STORY_MODE;
}

export function saveStory(story: string): void {
  localStorage.setItem(STORY_KEY, story);
}

export function readReportKind(): ReportKind {
  const saved = localStorage.getItem(REPORT_KEY);
  return saved !== null && Object.hasOwn(REPORT_LABELS, saved) ? (saved as ReportKind) : "early";
}

export function saveReportKind(kind: string): void {
  localStorage.setItem(REPORT_KEY, kind);
}

/** 이 브라우저의 모의 구매자(server spec 7-1절). 처음 상태로 지우면 새 사람이 됩니다. */
export function mockBuyer(): string {
  const saved = localStorage.getItem(BUYER_KEY);
  if (saved !== null) return saved;
  const buyer = `web-${crypto.randomUUID()}`;
  localStorage.setItem(BUYER_KEY, buyer);
  return buyer;
}

export function clearAll(): void {
  localStorage.removeItem(BUYER_KEY);
  localStorage.removeItem(OUTCOME_KEY);
  localStorage.removeItem(SERVER_KEY);
  localStorage.removeItem(SCENARIO_KEY);
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(STORY_KEY);
  localStorage.removeItem(REPORT_KEY);
}
