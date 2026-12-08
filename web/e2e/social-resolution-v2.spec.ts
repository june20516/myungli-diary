// social 신년 목표 v2(AQ1): v1과 같은 화면에 문항만 줄인 v2의 흐름(점수표, 탭 기록, 참여 집계 id)과
// v2 앱 유도 버튼(하단 앱 막대, 먹색 7칸 앱 버튼, design 앱 유도 버튼 명세)을 봅니다. v1에는 앱 막대가 없어야 합니다(E6).
// Endstate E4: 휴대폰(412x915) 결과 첫 화면에서 스크롤 없이 막대가 다 보이고, 글 대비 4.5:1 이상, 누름 영역 44px 이상.
import { expect, test, type Request } from "@playwright/test";
import { computeChart } from "@myungli/saju";
import { testRoutes } from "../social/src/config/routes.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { MODEL_V2 } from "../social/src/tests/new-year-resolution/model.ts";
import { TEST_ID_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { PHONE, answerAll, expectBarOnFirstScreen } from "./app-bar.ts";
import { SOCIAL_URL } from "./playwright.config.ts";
import { quizApiRequests, stubQuizApi, unexpectedQuizRequests } from "./quiz-stats.ts";

const { testPath, resultPath, sharedResultPath } = testRoutes(TEST_ID_V2);
const UI = loadNewYearResolution(TEST_ID_V2).ui;
const APP_LINK = `https://myungli-diary.app/get?c=${TEST_ID_V2}`;
const ANSWERS = MODEL_V2.questions.map((choices, index) => index % choices.length);

test.setTimeout(60_000);

test.beforeEach(async ({ context }) => {
  await stubQuizApi(context, null);
});

function birthChart() {
  const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

test.describe("앱 막대(E4)", () => {
  test.use({ viewport: PHONE });

  test("결과 페이지를 바로 열면(기본) 첫 화면에 막대가 다 보이고 v2 캠페인 주소로 감", async ({ page }) => {
    const resultId = judgeResolution(ANSWERS, null, MODEL_V2).resultId;
    await page.goto(resultPath(resultId));
    const bar = page.locator("a[data-app-bar]");
    await expectBarOnFirstScreen(page, bar);
    await expect(bar).toHaveAttribute("href", APP_LINK);
    await expect(bar).toHaveAccessibleName(UI.appButton);
  });

  test("생년월일 넣고 끝까지 푼 내 결과: 첫 화면 막대, 7칸 앱 버튼은 먹색과 아이콘, 집계는 v2 id", async ({ page }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto(testPath);
    await page.locator("[data-go='about']").click();
    await page.locator("#about-date").fill("1998.05.04");
    await page.locator("#about-time").fill("20:06");
    await page.locator("[data-about-next]").click();
    await answerAll(page, ANSWERS);
    const expected = judgeResolution(ANSWERS, birthChart(), MODEL_V2).resultId;
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectBarOnFirstScreen(page, page.locator("a[data-app-bar]"));

    const luckButton = page.locator(".luck a.press.app");
    await expect(luckButton).toHaveAttribute("href", APP_LINK);
    await expect(luckButton.locator("img.app-icon")).toBeVisible();
    const colors = await luckButton.evaluate((element) => ({ color: getComputedStyle(element).color, background: getComputedStyle(element).backgroundColor }));
    expect(colors).toEqual({ color: "rgb(255, 250, 240)", background: "rgb(43, 37, 35)" });

    await expect.poll(() => quizApiRequests(requests).filter((request) => request.method() === "POST").length).toBe(1);
    expect(unexpectedQuizRequests(requests, TEST_ID_V2, expected)).toEqual([]);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), `myungli-social:${TEST_ID_V2}`)).toBe(JSON.stringify({ resultId: expected, answers: ANSWERS }));
  });

  test("7칸 앱 버튼이 화면에 들어오면 막대가 숨고(inert), 벗어나면 다시 보임", async ({ page }) => {
    await page.goto(testPath);
    await page.locator("[data-go='about']").click();
    await page.locator("#about-date").fill("1998.05.04");
    await page.locator("[data-about-next]").click();
    await answerAll(page, ANSWERS);
    await expect(page).toHaveURL(/\/result\//);
    const bar = page.locator("a[data-app-bar]");
    await page.locator(".luck a.press.app").scrollIntoViewIfNeeded();
    await expect(bar).toHaveClass(/\baway\b/);
    expect(await bar.evaluate((element) => (element as HTMLElement).inert)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(bar).not.toHaveClass(/\baway\b/);
    expect(await bar.evaluate((element) => (element as HTMLElement).inert)).toBe(false);
  });

  test("끝까지 내리면 마지막 칸(나도 해 보기)이 막대에 가리지 않음", async ({ page }) => {
    await page.goto(resultPath(judgeResolution(ANSWERS, null, MODEL_V2).resultId));
    const bar = page.locator("a[data-app-bar]");
    await expect(bar).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const meToo = page.locator(".me-too");
    // 나도 해 보기 버튼이 보이면 막대는 숨고, 숨지 않았더라도 마지막 칸 아래 끝이 막대 위에 있어야 합니다.
    const meTooBottom = await meToo.evaluate((element) => element.getBoundingClientRect().bottom);
    const barTop = await bar.evaluate((element) => element.getBoundingClientRect().top);
    expect(meTooBottom).toBeLessThanOrEqual(barTop);
    await expect(bar).toHaveClass(/\baway\b/);
  });
});

test("v1 문항 진행 칸은 20칸 그대로(E6)", async ({ page }) => {
  await page.goto(testRoutes("new-year-resolution").testPath);
  await page.locator("[data-go='about']").click();
  await page.locator("[data-about-skip]").click();
  const tracks = await page.locator(".rprog-dots").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
  expect(tracks).toBe(20);
});

test("v1 결과지에는 앱 막대가 없고 7칸 앱 버튼도 v1 모양 그대로(E6)", async ({ page }) => {
  const v1 = testRoutes("new-year-resolution");
  await page.goto(v1.resultPath("body-proof"));
  await expect(page.locator("[data-app-bar]")).toHaveCount(0);
  await expect(page.locator(".luck a.press")).toHaveCount(1);
  await expect(page.locator(".luck a.press.app")).toHaveCount(0);
});

test("v2 문항 화면은 v2 문항 수만큼 진행하고 생년월일 없이 마치면 v2 결과 주소로", async ({ page }) => {
  await page.goto(testPath);
  await page.locator("[data-go='about']").click();
  await page.locator("[data-about-skip]").click();
  await expect(page.locator("[data-question]")).toHaveCount(MODEL_V2.questions.length);
  // 진행 칸은 문항 수만큼 한 줄을 나눔(design AQ1-DS2): v2 12칸.
  const tracks = await page.locator(".rprog-dots").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
  expect(tracks).toBe(MODEL_V2.questions.length);
  await answerAll(page, ANSWERS);
  await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judgeResolution(ANSWERS, null, MODEL_V2).resultId)}`);
});
