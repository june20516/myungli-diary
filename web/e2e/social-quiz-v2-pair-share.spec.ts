// 신년 취미 v2 친구와 나 그림 공유 순서(AQ6 F29, design 신년 취미 README "친구와 나 그림 버튼" 넘기는 방식과 "친구와 나 그림" 확인).
// navigator.share와 canShare를 바꿔 끼워 ① 파일과 글 ② 글과 함께는 거절하면 파일만 ③ 공유가 없으면 내려받기 ④ AbortError면 멈춤을 봅니다.
import { expect, test, type Page } from "@playwright/test";
import { judge } from "@myungli/quiz";
import { SHARE_PARAM, testRoutes } from "../social/src/config/routes.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { MODEL_V2 } from "../social/src/tests/new-year-hobby/model.ts";
import { TEST_ID_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { fillCopy } from "../social/src/text/josa.ts";
import { finishV2 } from "./app-bar.ts";
import { stubQuizApi } from "./quiz-stats.ts";

test.setTimeout(60_000);

const ROUTES = testRoutes(TEST_ID_V2);
const UI = loadNewYearHobby(TEST_ID_V2).ui;
const ANSWERS = MODEL_V2.questions.map((question, index) => index % question.choices.length);
const MY_ID = judge(MODEL_V2, ANSWERS, null).resultId;
const FRIEND_ID = loadNewYearHobby(TEST_ID_V2).results.find((result) => result.id !== MY_ID)?.id ?? "";

/** 공유 시트 흉내: both(파일과 글 받음), filesOnly(글과 함께는 거절), none(공유 없음), abort(사용자가 닫음). */
type ShareMode = "both" | "filesOnly" | "none" | "abort";

interface ShareCall {
  readonly files: readonly string[];
  readonly text: string | undefined;
  readonly url: string | undefined;
}

test.beforeEach(async ({ context, page }) => {
  await stubQuizApi(context, null);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function openPair(page: Page, mode: ShareMode): Promise<void> {
  await page.addInitScript((shareMode: ShareMode) => {
    const calls: ShareCall[] = [];
    Object.assign(window, { shareCalls: calls });
    if (shareMode === "none") {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
      return;
    }
    const canShare = (data?: ShareData): boolean => (data?.files?.length ?? 0) > 0 && !(shareMode === "filesOnly" && data?.text !== undefined);
    const share = (data?: ShareData): Promise<void> => {
      calls.push({ files: (data?.files ?? []).map((file) => file.name), text: data?.text, url: data?.url });
      return shareMode === "abort" ? Promise.reject(new DOMException("닫음", "AbortError")) : Promise.resolve();
    };
    Object.defineProperty(navigator, "canShare", { value: canShare, configurable: true });
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
  }, mode);
  await finishV2(page, `${ROUTES.testPath}?with=${FRIEND_ID}`, ANSWERS, null);
  await expect(page.locator("[data-when='friend']")).toBeVisible();
  await expect(page.locator("[data-result-page]")).toHaveAttribute("data-result-id", MY_ID);
}

const shareCalls = (page: Page): Promise<ShareCall[]> => page.evaluate(() => (window as unknown as { shareCalls: ShareCall[] }).shareCalls);
const FILE_NAME = `2027-pair-${FRIEND_ID}-${MY_ID}.png`;

/** 채운 `pairShareText` + 띄어쓰기 + 내 결과 공유 주소(6칸 공유 버튼과 같은 주소). 원고에 키가 없으면 undefined. */
async function expectedText(page: Page): Promise<string | undefined> {
  if (UI.pairShareText === undefined) return undefined;
  const percent = Number(await page.locator("[data-percent]").textContent());
  return `${fillCopy(UI.pairShareText, { n: percent })} ${new URL(ROUTES.sharedResultPath(MY_ID), page.url()).href}`;
}

test("① 파일과 글을 받는 공유 시트: 파일 하나와 글(공유 글 + 내 결과 공유 주소)", async ({ page }) => {
  await openPair(page, "both");
  await page.locator("[data-save-pair-image]").click();
  await expect.poll(async () => (await shareCalls(page)).length).toBe(1);
  const [call] = await shareCalls(page);
  expect(call?.files).toEqual([FILE_NAME]);
  expect(call?.url).toBeUndefined();
  // 원고에 pairShareText가 아직 없으면(writing 반영 전) 파일만 보냅니다(AQ6-DS4).
  expect(call?.text).toBe(await expectedText(page));
  if (call?.text !== undefined) expect(call.text).toContain(`${SHARE_PARAM}=`);
  await expect(page.locator("[data-save-pair-status]")).toHaveText(UI.savedNotice);
});

test("② 글과 함께는 거절하는 공유 시트: 파일만", async ({ page }) => {
  await openPair(page, "filesOnly");
  await page.locator("[data-save-pair-image]").click();
  await expect.poll(async () => (await shareCalls(page)).length).toBe(1);
  expect(await shareCalls(page)).toEqual([{ files: [FILE_NAME], text: undefined, url: undefined }]);
});

test("③ 공유가 없는 브라우저: 내려받기", async ({ page }) => {
  await openPair(page, "none");
  const downloading = page.waitForEvent("download");
  await page.locator("[data-save-pair-image]").click();
  expect((await downloading).suggestedFilename()).toBe(FILE_NAME);
  await expect(page.locator("[data-save-pair-status]")).toHaveText(UI.savedNotice);
});

test("④ 사용자가 공유 시트를 닫으면(AbortError) 다음 단계로 가지 않고 알림도 없음", async ({ page }) => {
  await openPair(page, "abort");
  let downloaded = false;
  page.on("download", () => {
    downloaded = true;
  });
  await page.locator("[data-save-pair-image]").click();
  await expect.poll(async () => (await shareCalls(page)).length).toBe(1);
  await expect(page.locator("[data-save-pair-image]")).toBeEnabled();
  await page.waitForTimeout(500);
  expect(await shareCalls(page)).toHaveLength(1);
  expect(downloaded).toBe(false);
  await expect(page.locator("[data-save-pair-status]")).toHaveText("");
});
