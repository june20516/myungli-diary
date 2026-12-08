// 셀프 테스트 참여 집계 API(/v1/quizzes/**, D148) 가로채기. 에뮬레이터에는 server가 없어 응답을 여기서 줍니다.
import type { BrowserContext, Page, Request } from "@playwright/test";

const QUIZ_API = "**/v1/quizzes/**";
const QUIZ_API_PREFIX = "/v1/quizzes/";

/**
 * stats 응답 본문(openapi QuizStats)을 주고 쓰기는 204입니다. null이면 읽기와 쓰기 모두 실패(503)합니다.
 * context에 걸면 새 탭까지 덮고, page에 건 것이 context보다 먼저입니다.
 */
export async function stubQuizApi(target: Page | BrowserContext, stats: unknown): Promise<void> {
  await target.route(QUIZ_API, async (route) => {
    if (stats === null) {
      await route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ type: "about:blank", status: 503 }) });
      return;
    }
    if (route.request().method() === "POST") {
      await route.fulfill({ status: 204 });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "Cache-Control": "public, max-age=60" }, body: JSON.stringify(stats) });
  });
}

/** 표시 기준을 넘은 집계: 합계 123,456명 중 shownId가 12,345명(10%), rareId가 100명(1% 미만). */
export function shownStats(resultIds: readonly string[], shownId: string, rareId: string): unknown {
  const others = resultIds.filter((id) => id !== shownId && id !== rareId);
  const rest = 123_456 - 12_345 - 100;
  const base = Math.floor(rest / others.length);
  const results = resultIds.map((id) => {
    if (id === shownId) return { id, count: 12_345 };
    if (id === rareId) return { id, count: 100 };
    return { id, count: id === others[0] ? rest - base * (others.length - 1) : base };
  });
  return { total: 123_456, displayThreshold: 1000, results };
}

export function quizApiRequests(requests: readonly Request[]): Request[] {
  return requests.filter((request) => new URL(request.url()).pathname.startsWith(QUIZ_API_PREFIX));
}

/** 집계 API 요청이 테스트 id(주소)와 결과 id(쓰기 본문)만 싣는지 봅니다. 어긋난 요청을 설명으로 돌려줍니다. */
export function unexpectedQuizRequests(requests: readonly Request[], quizId: string, resultId: string): string[] {
  return quizApiRequests(requests).flatMap((request) => {
    const url = new URL(request.url());
    if (url.search !== "" || url.hash !== "") return [`쿼리나 해시: ${request.url()}`];
    if (request.method() === "GET") return url.pathname === `${QUIZ_API_PREFIX}${quizId}/stats` && request.postData() === null ? [] : [`읽기: ${request.url()}`];
    if (request.method() !== "POST" || url.pathname !== `${QUIZ_API_PREFIX}${quizId}/participations`) return [`모르는 요청: ${request.method()} ${request.url()}`];
    const body: unknown = JSON.parse(request.postData() ?? "null");
    return JSON.stringify(body) === JSON.stringify({ resultId }) ? [] : [`쓰기 본문: ${request.postData() ?? ""}`];
  });
}

/** 주소를 열고 집계 응답이 온 뒤 스크립트가 칸을 채울 틈까지 기다립니다(칸이 "그려지지 않음"을 볼 때). */
export async function gotoAfterStats(page: Page, path: string): Promise<void> {
  const statsAnswered = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/stats"));
  await page.goto(path);
  await statsAnswered;
  await page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
}
