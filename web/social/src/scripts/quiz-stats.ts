// 셀프 테스트 참여 집계(D148, 메모 docs/specs/2026-12-04-wb2-result-stats-design.md 3절, server API /v1/quizzes/{quizId}/…).
// 같은 출처 경로(Hosting rewrite)로 부릅니다. server로 보내는 값은 테스트 id(주소)와 결과 id(본문)뿐이고,
// 생년월일, 사주 값, 답은 보내지 않습니다. 실패하거나 느리면 숫자 칸을 그리지 않고 화면은 그대로 둡니다.
import { fillCopy } from "../text/josa.ts";

/** 받기가 이보다 늦으면 칸을 그리지 않습니다(메모 3절 "예: 2초"). */
export const STATS_TIMEOUT_MS = 2000;

export interface QuizStats {
  /** 모든 결과의 참여 수 합계. */
  readonly total: number;
  /** 숫자를 보여 줄 최소 total(server가 정함, 메모 3절). */
  readonly displayThreshold: number;
  /** 결과 id → 참여 수. */
  readonly results: ReadonlyMap<string, number>;
}

/** 결과 비율 스티커 문구(writing `statShare`, `statShareRare`). */
export interface ShareCopy {
  readonly share: string;
  readonly rare: string;
}

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export const participationPath = (quizId: string): string => `/v1/quizzes/${encodeURIComponent(quizId)}/participations`;
export const statsPath = (quizId: string): string => `/v1/quizzes/${encodeURIComponent(quizId)}/stats`;

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** server 응답(openapi QuizStats)을 읽습니다. 모양이 다르면 null(칸을 그리지 않음). */
export function parseQuizStats(value: unknown): QuizStats | null {
  if (typeof value !== "object" || value === null) return null;
  const { total, displayThreshold, results } = value as Record<string, unknown>;
  if (!isCount(total) || !isCount(displayThreshold) || !Array.isArray(results)) return null;
  const counts = new Map<string, number>();
  for (const entry of results as unknown[]) {
    if (typeof entry !== "object" || entry === null) return null;
    const { id, count } = entry as Record<string, unknown>;
    if (typeof id !== "string" || !isCount(count)) return null;
    counts.set(id, count);
  }
  return { total, displayThreshold, results: counts };
}

/** 누적 참여가 표시 기준 이상일 때만 두 숫자를 보입니다(0명은 기준이 0이어도 보이지 않음). */
export function statsShown(stats: QuizStats): boolean {
  return stats.total > 0 && stats.total >= stats.displayThreshold;
}

/** 천 단위 쉼표(writing #1504 "{n}은 천 단위 쉼표"). */
export function formatCount(count: number): string {
  return new Intl.NumberFormat("en-US").format(count);
}

/** 누적 참여자 줄. 보일 수 없으면 null. */
export function countText(stats: QuizStats, template: string): string | null {
  return statsShown(stats) ? fillCopy(template, { n: formatCount(stats.total) }) : null;
}

/** 결과 비율 스티커. 정수 %로 반올림하고(100% 미만은 최대 99), 1% 미만이면 rare 문구입니다. 보일 수 없거나 모르는 결과면 null. */
export function shareText(stats: QuizStats, resultId: string, copy: ShareCopy): string | null {
  const count = stats.results.get(resultId);
  if (!statsShown(stats) || count === undefined) return null;
  const percent = (count / stats.total) * 100;
  if (percent < 1) return copy.rare;
  // 다른 결과 참여자가 있는데 반올림으로 100%가 되지 않게(1% 미만 처리와 짝), 100% 미만은 99까지만 보입니다.
  return fillCopy(copy.share, { n: percent < 100 ? Math.min(Math.round(percent), 99) : 100 });
}

/** 숫자 받기. 실패, 2초 넘김, 모양이 다르면 null입니다. */
export async function fetchQuizStats(quizId: string, fetcher: Fetcher = fetch, timeoutMs: number = STATS_TIMEOUT_MS): Promise<QuizStats | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(statsPath(quizId), { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return parseQuizStats(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 이 탭에서 그 테스트를 이미 셌다는 표시(개인 정보 없음, 탭을 닫으면 사라짐, 메모 3절). */
const countedKey = (quizId: string): string => `myungli-social:${quizId}:counted`;
/** 저장소가 막힌 브라우저에서도 같은 문서 안에서는 한 번만 셉니다. */
const countedInMemory = new Set<string>();

function alreadyCounted(quizId: string, storage: Storage | undefined): boolean {
  if (countedInMemory.has(quizId)) return true;
  if (storage === undefined) return false;
  try {
    return storage.getItem(countedKey(quizId)) !== null;
  } catch {
    return false;
  }
}

function markCounted(quizId: string, storage: Storage | undefined): void {
  countedInMemory.add(quizId);
  try {
    storage?.setItem(countedKey(quizId), "1");
  } catch {
    // 사생활 모드 등에서 막힘: 메모리 표시만 남김
  }
}

/**
 * 자기 결과를 처음 볼 때 한 번 셉니다. 같은 탭에서 다시 해도 테스트마다 한 번이고, 보내기 전에 표시를 남겨 실패해도 다시 보내지 않습니다.
 * 보냈으면 true. 응답은 기다리지 않습니다.
 */
export function recordParticipation(
  quizId: string,
  resultId: string,
  storage: Storage | undefined = globalThis.sessionStorage,
  fetcher: Fetcher = fetch,
): boolean {
  if (alreadyCounted(quizId, storage)) return false;
  markCounted(quizId, storage);
  fetcher(participationPath(quizId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resultId }),
    keepalive: true,
  }).catch(() => undefined);
  return true;
}

/** 테스트에서 메모리 표시를 지웁니다. */
export function resetCountedForTest(): void {
  countedInMemory.clear();
}

/** 줄에 넘치면 글자를 1px씩 줄입니다(design 신년 취미 "참여 숫자", 척도 스티커와 같은 규칙). 글꼴이 다 온 뒤에 잽니다. */
function fitWidth(element: HTMLElement): void {
  const min = Number(element.dataset.fitMin);
  const container = element.parentElement;
  if (!Number.isFinite(min) || container === null) return;
  void document.fonts.ready.then(() => {
    // 스티커가 그림 상자 왼쪽 밖으로 나간 만큼(left가 음수)은 상자 폭을 넘겨도 되므로 비교에서 뺍니다.
    const overhang = Math.max(0, -Number.parseFloat(getComputedStyle(element).left) || 0);
    for (let size = Number.parseFloat(getComputedStyle(element).fontSize); size >= min; size--) {
      element.style.fontSize = `${size}px`;
      if (element.offsetWidth - overhang <= container.clientWidth) break;
    }
  });
}

function fill(element: HTMLElement, text: string | null): void {
  if (text === null) return;
  element.textContent = text;
  element.hidden = false;
  fitWidth(element);
}

/**
 * 페이지의 숫자 칸을 채웁니다. 칸은 빌드가 문구 틀을 data 속성으로 실어 둡니다.
 * * `[data-participant-count]`: `data-template`(writing `statCount`)
 * * `[data-result-share]`: `data-template`(`statShare`), `data-rare`(`statShareRare`), 결과 id는 resultId
 * 숫자가 없으면 칸은 처음 모습(숨김 또는 빈 줄) 그대로입니다.
 */
export async function showQuizStats(root: ParentNode, quizId: string, resultId: string | null = null, fetcher: Fetcher = fetch): Promise<void> {
  const countLines = [...root.querySelectorAll<HTMLElement>("[data-participant-count]")];
  const shareSticker = resultId === null ? null : root.querySelector<HTMLElement>("[data-result-share]");
  if (countLines.length === 0 && shareSticker === null) return;
  const stats = await fetchQuizStats(quizId, fetcher);
  if (stats === null) return;
  for (const line of countLines) {
    const template = line.dataset.template;
    if (template !== undefined) fill(line, countText(stats, template));
  }
  const share = shareSticker?.dataset.template;
  const rare = shareSticker?.dataset.rare;
  if (shareSticker && resultId !== null && share !== undefined && rare !== undefined) fill(shareSticker, shareText(stats, resultId, { share, rare }));
}
