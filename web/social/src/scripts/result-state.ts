// 결과지 상태(메모 3절, #1418 지휘 답). 결과 주소를 열었을 때 페이지 메모리와 이 탭 기록으로 정합니다.
import type { Chart } from "@myungli/saju";
import type { Session, TabRecord } from "./session.ts";

export type ResultState =
  /** 이 탭에서 마친 내 결과. chart가 없으면 생년월일 건너뜀(사주 칸이 입력 권유). refreshed면 메모리가 비어 다시 읽은 것. */
  | { readonly kind: "mine"; readonly answers: readonly number[]; readonly chart: Chart | null; readonly refreshed: boolean }
  /** 공유로 열어 봄: 띠, "나도 해 보기", 저장 줄과 다시 하기 숨김. */
  | { readonly kind: "visitor" };

export function resolveResultState(session: Session | null, tab: TabRecord | null, pageResultId: string): ResultState {
  if (session && session.resultId === pageResultId) return { kind: "mine", answers: session.answers, chart: session.chart, refreshed: false };
  if (tab && tab.resultId === pageResultId) return { kind: "mine", answers: tab.answers, chart: null, refreshed: true };
  return { kind: "visitor" };
}
