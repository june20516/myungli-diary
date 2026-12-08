// 테스트 한 번의 상태. 생년월일과 사주 값은 이 모듈 변수(페이지 메모리)에만 둡니다(메모 2절).
// ClientRouter로 화면을 옮겨 문서를 새로 읽지 않으므로 시작부터 결과지까지 이어집니다.
// 이 탭의 sessionStorage에는 결과 id와 답만 둡니다(새로 고침 구별, #1418 지휘 답).
import type { Chart } from "@myungli/saju";

export interface Session {
  /** 세션을 남긴 테스트. 다른 테스트 결과지에서는 이 세션을 쓰지 않습니다. */
  readonly testId: string;
  readonly answers: readonly number[];
  /** 생년월일을 건너뛰었으면 null. */
  readonly chart: Chart | null;
  readonly resultId: string;
}

let current: Session | null = null;

export function setSession(session: Session): void {
  current = session;
}

export function getSession(): Session | null {
  return current;
}

export function clearSession(): void {
  current = null;
}

export interface TabRecord {
  readonly resultId: string;
  readonly answers: readonly number[];
}

/** 테스트마다 따로 둡니다. */
const tabKey = (testId: string): string => `myungli-social:${testId}`;

/** 이 탭 기록. 저장소를 쓸 수 없는 브라우저면 조용히 건너뜁니다(그때 새로 고침은 공유로 열어 봄과 같아짐). */
export function saveTabRecord(testId: string, record: TabRecord, storage: Storage | undefined = globalThis.sessionStorage): void {
  try {
    storage?.setItem(tabKey(testId), JSON.stringify({ resultId: record.resultId, answers: record.answers }));
  } catch {
    // 사생활 모드 등에서 막힘
  }
}

/** 탭 기록. 답이 지금 문항과 맞지 않으면(배포로 문항이 바뀐 뒤 등) isValidAnswers로 걸러 없음으로 봅니다. */
export function readTabRecord(testId: string, isValidAnswers: (answers: readonly number[]) => boolean, storage: Storage | undefined = globalThis.sessionStorage): TabRecord | null {
  let raw: string | null;
  try {
    raw = storage?.getItem(tabKey(testId)) ?? null;
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { resultId, answers } = value as { resultId?: unknown; answers?: unknown };
    if (typeof resultId !== "string" || !Array.isArray(answers) || !answers.every((answer) => Number.isInteger(answer))) return null;
    return isValidAnswers(answers as number[]) ? { resultId, answers: answers as number[] } : null;
  } catch {
    return null;
  }
}
