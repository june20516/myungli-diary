// 결과지 상태(메모 3절 "결과지 상태는 기본 위에 얹습니다", #1418 지휘 코멘트 2026-12-01).
// 가장 아무것도 아닌 기본을 먼저 두고, 근거가 있을 때만 내 결과나 친구가 보냄을 얹습니다.
import type { Chart } from "@myungli/saju";
import type { Session, TabRecord } from "./session.ts";

export type ResultState =
  /** 이 탭에서 마친 내 결과. chart가 없으면 생년월일 건너뜀(사주 칸이 입력 권유). refreshed면 메모리가 비어 탭 기록으로 다시 읽은 것. */
  | { readonly kind: "mine"; readonly answers: readonly number[]; readonly chart: Chart | null; readonly refreshed: boolean }
  /** 친구가 보냄: 기본 위에 띠, "나도 해 보기"는 친구 링크로 시작. */
  | { readonly kind: "shared" }
  /** 기본: 정적 HTML 그대로(띠, 저장 줄, 다시 하기, 사주 칸 없음). */
  | { readonly kind: "base" };

/** 결과지 페이지: 어느 테스트의 어느 결과인지. */
export interface ResultPage {
  readonly testId: string;
  readonly resultId: string;
}

/** tab은 이미 그 테스트의 탭 기록(readTabRecord(testId))이고, 메모리 세션은 테스트 id까지 같아야 내 결과입니다. */
export function resolveResultState(session: Session | null, tab: TabRecord | null, page: ResultPage, shareMarked: boolean): ResultState {
  const pageResultId = page.resultId;
  if (session && session.testId === page.testId && session.resultId === pageResultId) return { kind: "mine", answers: session.answers, chart: session.chart, refreshed: false };
  if (tab && tab.resultId === pageResultId) return { kind: "mine", answers: tab.answers, chart: null, refreshed: true };
  return shareMarked ? { kind: "shared" } : { kind: "base" };
}
