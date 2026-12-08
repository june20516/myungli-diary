// social 신년 취미 v2(AQ1): v1과 같은 화면에 문항만 줄인 v2의 흐름(점수표, 보정값, 탭 기록, 참여 집계 id)과
// v2 앱 유도 버튼(하단 앱 막대, 먹색 7칸 앱 버튼, design 앱 유도 버튼 명세 신년 취미 열)을 봅니다. v1에는 앱 막대가 없어야 합니다(E6).
// Endstate E4: 휴대폰(412x915) 결과 첫 화면에서 스크롤 없이 막대가 다 보이고, 글 대비 4.5:1 이상, 누름 영역 44px 이상.
import { expect, test, type Page, type Request } from "@playwright/test";
import { computeChart, weakestElement } from "@myungli/saju";
import { judge } from "@myungli/quiz";
import { testRoutes } from "../social/src/config/routes.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { MODEL, MODEL_V2 } from "../social/src/tests/new-year-hobby/model.ts";
import { TEST_ID_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { PHONE, answerAll, expectBarOnFirstScreen } from "./app-bar.ts";
import { SOCIAL_URL } from "./playwright.config.ts";
import { quizApiRequests, stubQuizApi, unexpectedQuizRequests } from "./quiz-stats.ts";

const { testPath, resultPath, sharedResultPath } = testRoutes(TEST_ID_V2);
const UI = loadNewYearHobby(TEST_ID_V2).ui;
const APP_LINK = `https://myungli-diary.app/get?c=${TEST_ID_V2}`;
const ANSWERS = MODEL_V2.questions.map((question, index) => index % question.choices.length);
/** design 명세 신년 취미 열: `--color-neutral-900` 바탕, `--color-white` 글. */
const APP_COLORS = { color: "rgb(255, 255, 255)", background: "rgb(43, 43, 42)" };

test.setTimeout(60_000);

test.beforeEach(async ({ context }) => {
  await stubQuizApi(context, null);
});

function birthLacking() {
  const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
  if (!chart.ok) throw new Error(chart.error);
  return weakestElement(chart.chart.elements);
}

async function finishWithBirth(page: Page): Promise<string> {
  await page.goto(testPath);
  await page.locator("[data-go='about']").click();
  await page.locator("#about-date").fill("1998.05.04");
  await page.locator("#about-time").fill("20:06");
  await page.locator("[data-about-next]").click();
  await answerAll(page, ANSWERS);
  const expected = judge(MODEL_V2, ANSWERS, birthLacking()).resultId;
  await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
  return expected;
}

test.describe("앱 막대(E4)", () => {
  test.use({ viewport: PHONE });

  test("결과 페이지를 바로 열면(기본) 첫 화면에 막대가 다 보이고 v2 캠페인 주소로 감", async ({ page }) => {
    await page.goto(resultPath(judge(MODEL_V2, ANSWERS, null).resultId));
    const bar = page.locator("a[data-app-bar]");
    await expectBarOnFirstScreen(page, bar);
    await expect(bar).toHaveAttribute("href", APP_LINK);
    await expect(bar).toHaveAccessibleName(UI.appButton);
    expect(await bar.evaluate((element) => ({ color: getComputedStyle(element).color, background: getComputedStyle(element).backgroundColor }))).toEqual(APP_COLORS);
  });

  test("생년월일 넣고 끝까지 푼 내 결과: 첫 화면 막대, 7칸 앱 버튼은 먹색과 아이콘, 집계는 v2 id", async ({ page }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    const expected = await finishWithBirth(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectBarOnFirstScreen(page, page.locator("a[data-app-bar]"));

    const sajuButton = page.locator("[data-when='birth'] a.btn.app");
    await expect(sajuButton).toHaveAttribute("href", APP_LINK);
    await expect(sajuButton.locator("img.app-icon")).toBeVisible();
    expect(await sajuButton.evaluate((element) => ({ color: getComputedStyle(element).color, background: getComputedStyle(element).backgroundColor }))).toEqual(APP_COLORS);

    await expect.poll(() => quizApiRequests(requests).filter((request) => request.method() === "POST").length).toBe(1);
    expect(unexpectedQuizRequests(requests, TEST_ID_V2, expected)).toEqual([]);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), `myungli-social:${TEST_ID_V2}`)).toBe(JSON.stringify({ resultId: expected, answers: ANSWERS }));
  });

  test("7칸 앱 버튼이 화면에 들어오면 막대가 숨고(inert), 벗어나면 다시 보임", async ({ page }) => {
    await finishWithBirth(page);
    const bar = page.locator("a[data-app-bar]");
    await page.locator("[data-when='birth'] a.btn.app").scrollIntoViewIfNeeded();
    await expect(bar).toHaveClass(/\baway\b/);
    expect(await bar.evaluate((element) => (element as HTMLElement).inert)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(bar).not.toHaveClass(/\baway\b/);
    expect(await bar.evaluate((element) => (element as HTMLElement).inert)).toBe(false);
  });

  test("끝까지 내리면 마지막 칸(나도 해 보기)이 막대에 가리지 않음", async ({ page }) => {
    await page.goto(resultPath(judge(MODEL_V2, ANSWERS, null).resultId));
    const bar = page.locator("a[data-app-bar]");
    await expect(bar).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const lastBottom = await page.locator("[data-when='start']").evaluate((element) => element.getBoundingClientRect().bottom);
    const barTop = await bar.evaluate((element) => element.getBoundingClientRect().top);
    expect(lastBottom).toBeLessThanOrEqual(barTop);
    await expect(bar).toHaveClass(/\baway\b/);
  });
});

test("v1 결과지에는 앱 막대가 없고 7칸 앱 버튼도 v1 모양 그대로(E6)", async ({ page }) => {
  await page.goto(testRoutes("new-year-hobby").resultPath("hiking"));
  await expect(page.locator("[data-app-bar]")).toHaveCount(0);
  await expect(page.locator("[data-when='birth'] a.btn.primary")).toHaveCount(1);
  await expect(page.locator("a.btn.app")).toHaveCount(0);
});

test("v1 문항 수는 그대로(E6)", async ({ page }) => {
  await page.goto(testRoutes("new-year-hobby").testPath);
  await expect(page.locator("[data-question]")).toHaveCount(MODEL.questions.length);
  await expect(page.locator("[data-q-jump]")).toHaveCount(MODEL.questions.length);
});

test("v2 문항 화면은 v2 문항 수만큼 진행하고 생년월일 없이 마치면 v2 결과 주소로", async ({ page }) => {
  await page.goto(testPath);
  await page.locator("[data-go='about']").click();
  await page.locator("[data-about-skip]").click();
  await expect(page.locator("[data-question]")).toHaveCount(MODEL_V2.questions.length);
  await expect(page.locator("[data-q-jump]")).toHaveCount(MODEL_V2.questions.length);
  await answerAll(page, ANSWERS);
  await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judge(MODEL_V2, ANSWERS, null).resultId)}`);
});
