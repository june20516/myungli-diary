// 문장 검토 도구 artifact(#1622): claude.ai artifact처럼 `/_f/<게시 버전>/` 아래에서만 파일이 나올 때(e2e/artifact-server.ts)
// 두 퀴즈의 모든 상태가 실제 화면으로 그려지고, 요청이 artifact DB(흉내)나 이 브라우저에 남는지 봅니다.
import { expect, test, type Page } from "@playwright/test";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { TEST_ID_V2 as HOBBY_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { TEST_ID_V2 as RESOLUTION_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { reviewStates } from "../social/src/review/plan.ts";
import { REVIEW_COLLECTION } from "../social/src/review/store.ts";
import { ARTIFACT_PREFIX } from "./artifact-server.ts";

test.setTimeout(120_000);

const TESTS = [
  { testId: RESOLUTION_V2, questionCount: loadNewYearResolution(RESOLUTION_V2).questions.length },
  { testId: HOBBY_V2, questionCount: loadNewYearHobby(HOBBY_V2).questions.length },
] as const;

/** 사이트 파일 요청 중 실패한 것(artifact에서 막히는 집계 API `/v1/`는 뺌). */
function failedSiteRequests(page: Page): string[] {
  const failed: string[] = [];
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && !path.startsWith("/v1/")) failed.push(`${response.status()} ${path}`);
  });
  page.on("requestfailed", (request) => {
    const path = new URL(request.url()).pathname;
    if (!path.startsWith("/v1/")) failed.push(`실패 ${path}`);
  });
  return failed;
}

/** 상태를 엽니다. 보기는 기본 "전체"(모든 문장 줄), 기본 보기("조치한 것만")를 볼 때는 null. */
async function openState(page: Page, testId: string, stateId: string, label: string, view: "all" | null = "all"): Promise<void> {
  await page.goto(`${ARTIFACT_PREFIX}review/${testId}/`);
  await expect(page.locator("[data-review-where]")).toHaveText(/저장 위치: (이 브라우저|artifact DB)/);
  if (view !== null) await page.selectOption("[data-review-view]", view);
  await page.selectOption("[data-review-state]", stateId);
  await page.click("[data-review-go]");
  await expect(page.locator("[data-review-status]")).toHaveText(new RegExp(`^${label.replace(/[()]/g, "\\$&")}: 문장 \\d+개$`), { timeout: 100_000 });
}

test("첫 화면은 검토 도구 목록이고 두 퀴즈로 감", async ({ page }) => {
  const failed = failedSiteRequests(page);
  await page.goto(ARTIFACT_PREFIX);
  for (const { testId } of TESTS) await expect(page.locator(`a[href="review/${testId}/"]`)).toBeVisible();
  await page.click(`a[href="review/${HOBBY_V2}/"]`);
  await expect(page).toHaveURL(new RegExp(`${ARTIFACT_PREFIX}review/${HOBBY_V2}/$`));
  expect(failed).toEqual([]);
});

for (const { testId, questionCount } of TESTS) {
  for (const state of reviewStates(testId, questionCount)) {
    test(`${testId} ${state.id}: 실제 화면으로 그림`, async ({ page }) => {
      const failed = failedSiteRequests(page);
      await openState(page, testId, state.id, state.label);
      const frame = page.frameLocator("[data-review-frame]");
      await expect(frame.locator("main:not([hidden])").first()).toBeVisible();
      const framePath = await page.locator("[data-review-frame]").evaluate((element) => (element as HTMLIFrameElement).contentWindow?.location.pathname ?? "");
      expect(framePath.startsWith(`${ARTIFACT_PREFIX}test/${testId}/`)).toBe(true);
      // 글꼴과 그림이 실제로 실렸는지(뿌리 밖으로 새지 않음)
      const broken = await page.locator("[data-review-frame]").evaluate((element) => {
        const doc = (element as HTMLIFrameElement).contentDocument;
        return doc ? [...doc.images].filter((image) => image.complete && image.naturalWidth === 0 && image.getClientRects().length > 0).map((image) => image.src) : ["문서 없음"];
      });
      expect(broken).toEqual([]);
      expect(failed).toEqual([]);
    });
  }
}

/** 틀(`{answer}` 같은 자리표시자)에 맞는 글인지 보는 정규식. */
const templatePattern = (template: string): RegExp =>
  new RegExp(`^${template.split(/\{\w+(?::[^}]+)?\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}$`);

const RESOLUTION_WHY = loadNewYearResolution(RESOLUTION_V2).why;

/** 생년월일 있음 상태마다 결과지에 보여야 할 칸과 문구(#1639). */
const BIRTH_STATES = [
  { testId: RESOLUTION_V2, stateId: "result-mine-answer", shown: "[data-when='pair']", why: templatePattern(RESOLUTION_WHY.answer) },
  { testId: RESOLUTION_V2, stateId: "result-mine-luck", shown: "[data-when='pair']", why: templatePattern(RESOLUTION_WHY.luck) },
  { testId: RESOLUTION_V2, stateId: "result-mine-match", shown: "[data-when='match']", why: templatePattern(RESOLUTION_WHY.match) },
  { testId: HOBBY_V2, stateId: "result-mine-birth", shown: "[data-when='birth'][data-saju-why]", why: null },
] as const;

for (const fetchBlocked of [false, true]) {
  for (const { testId, stateId, shown, why } of BIRTH_STATES) {
    const when = fetchBlocked ? "결과 HTML fetch가 막혀 일반 이동일 때도 " : "";
    test(`${testId} ${stateId}: ${when}생년월일 반영 화면`, async ({ page }) => {
      // artifact 안에서는 ClientRouter의 결과 HTML fetch가 실패해 일반 이동이 되고, 메모리의 생년월일이 사라졌습니다(#1639).
      if (fetchBlocked) await page.route("**/result/**", (route) => (route.request().resourceType() === "fetch" ? route.abort() : route.continue()));
      const state = TESTS.flatMap((entry) => (entry.testId === testId ? reviewStates(testId, entry.questionCount) : [])).find((entry) => entry.id === stateId);
      if (state === undefined) throw new Error(`상태 없음: ${stateId}`);
      await openState(page, testId, state.id, state.label);
      const frame = page.frameLocator("[data-review-frame]");
      await expect(frame.locator("[data-when='birth']").first()).toBeVisible();
      await expect(frame.locator("[data-when='nobirth']")).toBeHidden();
      await expect(frame.locator(shown).first()).toBeVisible();
      if (why !== null) await expect(frame.locator("[data-why]")).toHaveText(why);
    });
  }
}

const HOBBY = loadNewYearHobby(HOBBY_V2);
const FRIEND_STATE = reviewStates(HOBBY_V2, HOBBY.questions.length).find((state) => state.id === "result-mine-friend");

/** 두 결과의 짝 문장과 그 원고 키(짝은 a, b 순서 하나로만 있음). */
function pairOf(mine: string, friend: string): { readonly line: string; readonly key: string } {
  const pair = HOBBY.pairs.find((entry) => (entry.a === mine && entry.b === friend) || (entry.a === friend && entry.b === mine));
  if (pair === undefined) throw new Error(`짝 없음: ${mine}, ${friend}`);
  return { line: pair.line, key: `pairs[${pair.a}|${pair.b}].line` };
}

/** 친구 상태 화면에 그 짝 문장이 보이고, 문장 목록에 그 짝의 키가 있음. */
async function expectPair(page: Page, mine: string, friend: string): Promise<void> {
  const { line, key } = pairOf(mine, friend);
  await expect(page.locator("[data-review-friend]")).toHaveValue(friend);
  await expect(page.frameLocator("[data-review-frame]").locator("[data-pair-line]")).toHaveText(line, { timeout: 100_000 });
  await expect(page.locator("[data-review-status]")).toHaveText(/: 문장 \d+개$/, { timeout: 100_000 });
  await expect(page.locator("[data-review-list] .review-key", { hasText: key })).toHaveCount(1);
}

test("신년 취미 친구 링크 상태: 친구 결과를 바꾸면 그 짝의 문장이 보임", async ({ page }) => {
  if (FRIEND_STATE === undefined) throw new Error("친구 상태 없음");
  const [mine, defaultFriend, , , , other] = HOBBY.results.map((result) => result.id);
  if (mine === undefined || defaultFriend === undefined || other === undefined) throw new Error("결과가 모자람");
  await openState(page, HOBBY_V2, FRIEND_STATE.id, FRIEND_STATE.label);
  await expectPair(page, mine, defaultFriend);
  await page.locator("[data-review-friend]").selectOption(other);
  await expectPair(page, mine, other);
  await page.getByRole("button", { name: "다음 친구 결과" }).click();
  await expectPair(page, mine, HOBBY.results[6]?.id ?? "");
});

test("신년 취미 친구 링크 상태: 내 결과와 같은 결과 짝도 고를 수 있음", async ({ page }) => {
  if (FRIEND_STATE === undefined) throw new Error("친구 상태 없음");
  const mine = HOBBY.results[0]?.id ?? "";
  await openState(page, HOBBY_V2, FRIEND_STATE.id, FRIEND_STATE.label);
  await page.getByRole("button", { name: "이전 친구 결과" }).click();
  await expectPair(page, mine, mine);
});

test("친구 결과 칸은 친구 링크 상태를 고를 때만 보임", async ({ page }) => {
  for (const { testId, questionCount } of TESTS) {
    await page.goto(`${ARTIFACT_PREFIX}review/${testId}/`);
    for (const state of reviewStates(testId, questionCount)) {
      await page.selectOption("[data-review-state]", state.id);
      await expect(page.locator("[data-review-friend]")).toBeVisible({ visible: state.kind === "flow" && state.friend });
    }
  }
});

test("artifact DB가 없으면 요청이 이 브라우저에 남음", async ({ page }) => {
  await openState(page, HOBBY_V2, "start", "시작");
  await expect(page.locator("[data-review-where]")).toHaveText("저장 위치: 이 브라우저");
  await expect(page.locator("[data-review-clear]")).toBeVisible();
  await page.locator("[data-review-list] li").first().locator("button").last().click();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]") as unknown[], `myungli-review:${HOBBY_V2}`);
  expect(stored).toHaveLength(1);
});

/** artifact 런타임 흉내: claude.use("db")가 컬렉션 하나짜리 메모리 DB를 줌. 페이지를 다시 열어도 남게 sessionStorage에 둡니다. */
async function mockArtifactDb(page: Page, seed: Record<string, Record<string, unknown>> = {}): Promise<void> {
  await page.addInitScript((initial) => {
    const KEY = "e2e-artifact-db";
    // 처음 열 때만 심은 문서를 둡니다(다시 열면 그동안 바뀐 문서가 남음).
    if (sessionStorage.getItem(KEY) === null) sessionStorage.setItem(KEY, JSON.stringify(initial));
    const read = (): Record<string, Record<string, unknown>> => JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, Record<string, unknown>>;
    const write = (docs: Record<string, Record<string, unknown>>): void => sessionStorage.setItem(KEY, JSON.stringify(docs));
    let next = 0;
    const query = (path: string, filters: [string, unknown][]): object => ({
      where: (field: string, _op: string, value: unknown) => query(path, [...filters, [field, value]]),
      get: () =>
        Promise.resolve({
          docs: Object.entries(read())
            .filter(([key, body]) => key.startsWith(`${path}/`) && filters.every(([field, value]) => body[field] === value))
            .map(([key, body]) => ({ id: key.slice(path.length + 1), data: () => body })),
        }),
    });
    const db = {
      collection: (path: string) => ({
        ...query(path, []),
        doc: (id = `d${Date.now()}${(next += 1)}`) => ({
          id,
          set: (data: Record<string, unknown>) => Promise.resolve(write({ ...read(), [`${path}/${id}`]: data })),
          delete: () => Promise.resolve(write(Object.fromEntries(Object.entries(read()).filter(([key]) => key !== `${path}/${id}`)))),
        }),
      }),
    };
    (globalThis as { claude?: unknown }).claude = { use: (name: string) => Promise.resolve(name === "db" ? db : null) };
  }, seed);
}

/** 흉내 DB의 문서(경로, 본문). */
const artifactDocs = (page: Page): Promise<Record<string, Record<string, unknown>>> =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("e2e-artifact-db") ?? "{}") as Record<string, Record<string, unknown>>);

test("artifact DB가 있으면 요청이 DB 문서 하나로 남고 다시 열어도 보임", async ({ page }) => {
  await mockArtifactDb(page);
  await openState(page, RESOLUTION_V2, "start", "시작");
  await expect(page.locator("[data-review-where]")).toHaveText("저장 위치: artifact DB(Claude가 읽음)");
  await expect(page.locator("[data-review-clear]")).toBeHidden();
  const first = page.locator("[data-review-list] li").first();
  await first.locator("select").selectOption("edit");
  await first.locator("textarea").first().fill("고친 문장");
  await first.locator("textarea").nth(1).fill("메모");
  await first.locator("button").last().click();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  const entries = Object.entries(await artifactDocs(page));
  expect(entries).toHaveLength(1);
  const [path, body] = entries[0] ?? ["", {}];
  expect(path.startsWith(`${REVIEW_COLLECTION}/`)).toBe(true);
  expect(body).toMatchObject({ testId: RESOLUTION_V2, state: "start", kind: "edit", text: "고친 문장", memo: "메모", status: "open", resultId: null });
  expect(typeof body.createdAt).toBe("string");
  // 요청 필드와 작성 시각, 처리 상태만 남음(생년월일 없음)
  expect(Object.keys(body).sort()).toEqual(["createdAt", "key", "kind", "memo", "original", "resultId", "state", "status", "testId", "text"]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.reload();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  await page.locator("[data-review-items] li button").click();
  await expect(page.locator("[data-review-count]")).toHaveText("0");
});

/** 요청 문서의 필드(요청 필드와 작성 시각, 처리 상태). */
const DOC_FIELDS = ["createdAt", "key", "kind", "memo", "original", "resultId", "state", "status", "testId", "text"];

/** 짝 문장 목록을 엽니다. 보기는 기본 "전체", 기본 보기("조치한 것만")를 볼 때는 null. */
async function openPairList(page: Page, view: "all" | null = "all"): Promise<void> {
  await page.goto(`${ARTIFACT_PREFIX}review/${HOBBY_V2}/`);
  await expect(page.locator("[data-review-where]")).toHaveText(/저장 위치: (이 브라우저|artifact DB)/);
  if (view !== null) await page.selectOption("[data-review-view]", view);
  await page.getByRole("button", { name: "짝 문장 목록(빠른 검토)" }).click();
  await expect(page.locator("[data-review-pairs]")).toBeVisible();
}

test("짝 문장 목록: 짝마다 한 행이고 내 결과, 보기(요청 없는 것만), 검색으로 거름", async ({ page }) => {
  await openPairList(page);
  const rows = page.locator("[data-pair-row]");
  await expect(rows).toHaveCount(HOBBY.pairs.length);
  expect(HOBBY.pairs.length).toBe(1225);
  await expect(page.locator("[data-pairs-count]")).toHaveText("짝 1225개");
  await expect(page.locator("[data-review-frame]")).toBeHidden();
  await expect(page.locator("[data-pair-group]")).toHaveCount(HOBBY.results.length);
  // 내 결과 하나: 그 결과가 든 짝마다 한 행이고 모두 그 결과가 내 결과
  const mine = HOBBY.results[2]?.id ?? "";
  await page.locator("[data-pairs-mine]").selectOption(mine);
  await expect(rows).toHaveCount(HOBBY.results.length);
  await expect(page.locator(`[data-pair-row]:not([data-pair-mine="${mine}"])`)).toHaveCount(0);
  // 검색: 한 짝 문장의 앞부분
  const { line } = pairOf(mine, HOBBY.results[10]?.id ?? "");
  await page.locator("[data-pairs-search]").fill(line.slice(0, 12));
  await expect(rows.filter({ hasText: line })).toHaveCount(1);
  await page.locator("[data-pairs-search]").fill("");
  await page.locator("[data-pairs-mine]").selectOption("");
  // 요청 없는 것만: 요청을 하나 남긴 뒤 다시 거르면 그 짝이 빠짐
  await page.locator("[data-review-view]").selectOption("untouched");
  await expect(rows).toHaveCount(HOBBY.pairs.length);
  const first = rows.first();
  await first.locator("[data-pair-request]").click();
  await page.locator("[data-pair-editor] select").selectOption("feedback");
  await page.locator("[data-pair-editor] [data-pair-add]").click();
  await expect(first.locator("[data-pair-requests]")).toHaveText("요청 1: 피드백 1");
  await page.locator("[data-review-view]").selectOption("all");
  await page.locator("[data-review-view]").selectOption("untouched");
  await expect(rows).toHaveCount(HOBBY.pairs.length - 1);
});

test("짝 문장 목록: 요청은 친구 링크 상태에서 남길 때와 같은 DB 문서", async ({ page }) => {
  await mockArtifactDb(page);
  await openPairList(page);
  await expect(page.locator("[data-review-where]")).toHaveText("저장 위치: artifact DB(Claude가 읽음)");
  const mine = HOBBY.results[4]?.id ?? "";
  const friend = HOBBY.results[1]?.id ?? "";
  const { line, key } = pairOf(mine, friend);
  await page.locator("[data-pairs-mine]").selectOption(mine);
  const row = page.locator(`[data-pair-row][data-pair-friend="${friend}"]`);
  await expect(row.locator("[data-pair-text]")).toHaveText(line);
  await expect(row.locator("[data-pair-requests]")).toBeHidden();
  await row.locator("[data-pair-request]").click();
  const editor = page.locator("[data-pair-editor]");
  await editor.getByLabel("새 문장").fill("고친 짝 문장");
  await editor.getByLabel("메모").fill("메모");
  await editor.locator("[data-pair-add]").click();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  await expect(row.locator("[data-pair-requests]")).toHaveText("요청 1: 고침 1");
  const entries = Object.entries(await artifactDocs(page));
  expect(entries).toHaveLength(1);
  const [path, body] = entries[0] ?? ["", {}];
  expect(path.startsWith(`${REVIEW_COLLECTION}/`)).toBe(true);
  expect(Object.keys(body).sort()).toEqual(DOC_FIELDS);
  expect(body).toMatchObject({ testId: HOBBY_V2, state: "result-mine-friend", resultId: mine, key, original: line, kind: "edit", text: "고친 짝 문장", memo: "메모", status: "open" });
  // 다시 열어도 그 짝에 요청 표시가 남음
  await page.reload();
  await page.getByRole("button", { name: "짝 문장 목록(빠른 검토)" }).click();
  await expect(page.locator(`[data-pair-row]`)).toHaveCount(1);
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  await expect(page.locator(`[data-pair-row][data-pair-key="${key}"] [data-pair-requests]`)).toHaveText("요청 1: 고침 1");
});

test("짝 문장 목록: 화면 흐름에서 남긴 짝 요청과 목록에서 남긴 요청이 같은 문서", async ({ page }) => {
  if (FRIEND_STATE === undefined) throw new Error("친구 상태 없음");
  await mockArtifactDb(page);
  const [mine, friend] = HOBBY.results.map((result) => result.id);
  if (mine === undefined || friend === undefined) throw new Error("결과가 모자람");
  const { key } = pairOf(mine, friend);
  await openState(page, HOBBY_V2, FRIEND_STATE.id, FRIEND_STATE.label);
  const item = page.locator("[data-review-list] li", { has: page.locator(".review-key", { hasText: key }) });
  await item.locator("select").selectOption("feedback");
  await item.getByRole("button", { name: "요청에 넣기" }).click();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  await page.getByRole("button", { name: "짝 문장 목록(빠른 검토)" }).click();
  await page.locator("[data-pairs-mine]").selectOption(mine);
  const row = page.locator(`[data-pair-row][data-pair-friend="${friend}"]`);
  await row.locator("[data-pair-request]").click();
  await page.locator("[data-pair-editor] select").selectOption("feedback");
  await page.locator("[data-pair-editor] [data-pair-add]").click();
  await expect(page.locator("[data-review-count]")).toHaveText("2");
  await expect(row.locator("[data-pair-requests]")).toHaveText("요청 2: 피드백 2");
  const bodies = Object.values(await artifactDocs(page)).map((body) => Object.fromEntries(Object.entries(body).filter(([field]) => field !== "createdAt")));
  expect(bodies).toHaveLength(2);
  expect(bodies[0]).toEqual(bodies[1]);
});

test("짝 문장 목록: 화면으로 보기는 그 내 결과와 친구 결과로 친구 링크 상태를 그림", async ({ page }) => {
  await openPairList(page);
  const mine = HOBBY.results[7]?.id ?? "";
  const friend = HOBBY.results[3]?.id ?? "";
  await page.locator("[data-pairs-mine]").selectOption(mine);
  await page.locator(`[data-pair-row][data-pair-friend="${friend}"] [data-pair-screen]`).click();
  await expect(page.locator("[data-review-pairs]")).toBeHidden();
  await expect(page.locator("[data-review-state]")).toHaveValue("result-mine-friend");
  await expect(page.locator("[data-review-result]")).toHaveValue(mine);
  await expectPair(page, mine, friend);
});

test("짝 문장 목록 버튼은 짝 문장이 있는 신년 취미에만 있음", async ({ page }) => {
  await page.goto(`${ARTIFACT_PREFIX}review/${RESOLUTION_V2}/`);
  await expect(page.locator("[data-review-state] option").first()).toBeAttached();
  await expect(page.locator("[data-review-pairs-toggle]")).toBeHidden();
  await expect(page.locator("[data-review-pairs]")).toBeHidden();
});

const RESOLUTION = loadNewYearResolution(RESOLUTION_V2);

/** 흉내 DB에 심을 요청 문서(경로 `review-requests/<id>`). */
const seededDoc = (id: string, body: Record<string, unknown>): Record<string, Record<string, unknown>> => ({
  [`${REVIEW_COLLECTION}/${id}`]: { resultId: null, text: "", memo: "", status: "open", ...body },
});

test("화면 문장 목록: 기본 보기는 조치한 것만이고 요청 줄마다 이전, 요청(시각 순), 지금이 보임", async ({ page }) => {
  const key = "ui.startButton";
  const now = RESOLUTION.ui.startButton;
  await mockArtifactDb(page, {
    // 늦게 남긴 피드백을 먼저 넣어도 시각 순으로 보임
    ...seededDoc("late", { testId: RESOLUTION_V2, key, state: "start", original: "옛 시작", kind: "feedback", memo: "버튼답게", createdAt: "2026-12-11T02:00:00.000Z", status: "done" }),
    ...seededDoc("early", { testId: RESOLUTION_V2, key, state: "start", original: "옛 시작", kind: "edit", text: now, createdAt: "2026-12-11T01:00:00.000Z" }),
  });
  await openState(page, RESOLUTION_V2, "start", "시작", null);
  await expect(page.locator("[data-review-view]")).toHaveValue("acted");
  const lines = page.locator("[data-review-list] > li:visible");
  await expect(lines).toHaveCount(1);
  const line = lines.first();
  await expect(line.locator(".review-key")).toContainText(key);
  await expect(line.locator("[data-trail-before]")).toContainText("옛 시작");
  const requests = line.locator("[data-trail-request]");
  await expect(requests).toHaveCount(2);
  await expect(requests.nth(0)).toHaveAttribute("data-kind", "edit");
  await expect(requests.nth(0)).toContainText(`고친 문장: ${now}`);
  await expect(requests.nth(0).locator("[data-trail-status]")).toHaveText("처리 전");
  await expect(requests.nth(1)).toHaveAttribute("data-kind", "feedback");
  await expect(requests.nth(1)).toContainText("메모: 버튼답게");
  await expect(requests.nth(1).locator("[data-trail-status]")).toHaveText("처리됨");
  await expect(line.locator("[data-trail-now]")).toContainText(now);
  await expect(line.locator("[data-trail-flag]")).toHaveText("바뀜");
  // 전체는 요청 없는 줄도, 요청 없는 것만은 그 줄을 빼고
  await page.selectOption("[data-review-view]", "all");
  expect(await lines.count()).toBeGreaterThan(1);
  await page.selectOption("[data-review-view]", "untouched");
  await expect(page.locator("[data-review-list] > li:visible", { has: page.locator(".review-key", { hasText: key }) })).toHaveCount(0);
  await expect(page.locator("[data-review-empty]")).toBeHidden();
  // 모은 요청도 키별로 같은 자취, 요청마다 빼기
  const group = page.locator("[data-review-item]");
  await expect(group).toHaveCount(1);
  await expect(group.locator("[data-trail-request]")).toHaveCount(2);
  await expect(group.locator("[data-trail-now]")).toContainText(now);
  await group.locator("[data-trail-request]").first().locator("[data-trail-remove]").click();
  await expect(page.locator("[data-review-count]")).toHaveText("1");
  await expect(group.locator("[data-trail-request]")).toHaveCount(1);
});

test("화면 문장 목록: 요청이 반영되지 않은 줄은 지금이 그대로로 보이고, 요청 줄이 없으면 안내", async ({ page }) => {
  const key = "ui.startButton";
  const now = RESOLUTION.ui.startButton;
  await mockArtifactDb(page, seededDoc("same", { testId: RESOLUTION_V2, key, state: "start", original: now, kind: "regenerate", memo: "더 힘 있게", createdAt: "2026-12-11T01:00:00.000Z" }));
  await openState(page, RESOLUTION_V2, "start", "시작", null);
  const line = page.locator("[data-review-list] > li:visible");
  await expect(line).toHaveCount(1);
  await expect(line.locator("[data-trail-flag]")).toHaveText("그대로");
  await expect(line.locator("[data-review-trail]")).toHaveAttribute("data-trail-unchanged", "");
  // 요청 없는 상태(문항 1)에서는 조치한 것만 보기에 줄이 없다는 안내
  await page.selectOption("[data-review-state]", "q1");
  await page.click("[data-review-go]");
  await expect(page.locator("[data-review-status]")).toHaveText(/: 문장 \d+개$/, { timeout: 100_000 });
  await expect(page.locator("[data-review-list] > li:visible")).toHaveCount(0);
  await expect(page.locator("[data-review-empty]")).toBeVisible();
});

test("짝 문장 목록: 기본 보기는 요청 있는 짝만이고 문장 칸에 이전, 요청, 지금이 보임", async ({ page }) => {
  const [mine, friend] = HOBBY.results.map((result) => result.id);
  if (mine === undefined || friend === undefined) throw new Error("결과가 모자람");
  const { line, key } = pairOf(mine, friend);
  await mockArtifactDb(
    page,
    seededDoc("pair", { testId: HOBBY_V2, key, state: "result-mine-friend", resultId: mine, original: "옛 짝 문장", kind: "regenerate", memo: "더 구체적으로", createdAt: "2026-12-11T01:00:00.000Z", status: "done" }),
  );
  await openPairList(page, null);
  await expect(page.locator("[data-review-view]")).toHaveValue("acted");
  const rows = page.locator("[data-pair-row]");
  await expect(rows).toHaveCount(1);
  await expect(page.locator("[data-pairs-count]")).toHaveText("짝 1개");
  const trail = rows.first().locator("[data-review-trail]");
  await expect(trail.locator("[data-trail-before]")).toContainText("옛 짝 문장");
  await expect(trail.locator("[data-trail-request]")).toContainText("메모: 더 구체적으로");
  await expect(trail.locator("[data-trail-status]")).toHaveText("처리됨");
  await expect(trail.locator("[data-trail-now]")).toContainText(line);
  await page.selectOption("[data-review-view]", "all");
  await expect(rows).toHaveCount(HOBBY.pairs.length);
});
