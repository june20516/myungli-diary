// social 신년 목표 테스트(#1472): 시작부터 결과 주소까지, 문항 진행 칸, 생년월일이 브라우저 밖이나 저장소로 나가지 않는지 봅니다.
import { expect, test, type Page, type Request } from "@playwright/test";
import { computeChart } from "@myungli/saju";
import { testRoutes } from "../social/src/config/routes.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { slashLines } from "../social/src/text/josa.ts";
import { SOCIAL_URL } from "./playwright.config.ts";

const TEST_ID = "new-year-resolution";
const { testPath: TEST_PATH, sharedResultPath } = testRoutes(TEST_ID);
const UI = loadNewYearResolution().ui;
const QUESTION_COUNT = MODEL.questions.length;
/** 생년월일 1998-05-04 20:06이 어떤 꼴로든 새는지 찾는 조각. */
const BIRTH_TEXT = "1998.05.04";
const BIRTH_PATTERNS = [/1998/, /19980504/, /05\.04/, /0504/, /20:06/, /2006/];
const FIRST_ANSWERS = Array.from({ length: QUESTION_COUNT }, () => 0);

/** 문항 20개를 움직임과 함께 다 풀면(고른 뒤 0.65초 + 떼기 0.52초, 대기 1.9초) 30초 가까이 걸립니다. */
test.setTimeout(90_000);

function birthLeaks(text: string): boolean {
  return BIRTH_PATTERNS.some((pattern) => pattern.test(text));
}

/** 요청에서 값이 실릴 수 있는 곳: 쿼리, 해시, 본문, 정적 파일(해시 이름)이 아닌 경로. */
function requestCarriesBirth(request: Request): boolean {
  const url = new URL(request.url());
  const isAsset = url.pathname.startsWith("/_astro/") || url.pathname.startsWith("/fonts/");
  return birthLeaks(`${url.search}${url.hash}${isAsset ? "" : url.pathname}`) || birthLeaks(request.postData() ?? "");
}

async function startTest(page: Page): Promise<void> {
  await page.goto(TEST_PATH);
  await page.locator("[data-go='about']").click();
}

async function answerAll(page: Page, answers: readonly number[]): Promise<void> {
  for (const [index, answer] of answers.entries()) {
    const question = page.locator(`[data-question="${index}"]`);
    await expect(question).toBeVisible();
    await question.locator(`[data-option="${answer}"]`).click();
  }
}

function birthChart() {
  const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

test("시작 화면: 버튼 아래 누적 참여자 줄 자리는 글자 없이 높이만 비워 둠", async ({ page }) => {
  await page.goto(TEST_PATH);
  const count = page.locator("[data-participant-count]");
  await expect(count).toHaveText("");
  expect((await count.boundingBox())?.height ?? 0).toBeGreaterThan(15);
  await expect(page.locator("[data-view='start'] h1")).toHaveText(slashLines(UI.startTitle).join(""));
});

test("생년월일 없이 끝까지 풀면 답만으로 판정한 결과의 공유 표시 주소로 옮겨 감", async ({ page }) => {
  await startTest(page);
  await page.locator("[data-about-skip]").click();
  await answerAll(page, FIRST_ANSWERS);
  await expect(page.locator("[data-view='wait']")).toBeVisible();
  const expected = judgeResolution(FIRST_ANSWERS, null).resultId;
  await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
});

test.describe("문항 진행 칸", () => {
  test("답한 칸은 채우고 지금 칸 표시, 답한 문항과 다음 칸까지 앞뒤로 옮겨 감", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, [0, 1, 2]);
    const box = (index: number) => page.locator(`[data-q-jump="${index}"]`);
    await expect(page.locator("[data-question='3']")).toBeVisible();
    await expect(page.locator("[data-q-progress]")).toHaveText(UI.progress.replace("{n}", "4"));
    await expect(box(3)).toHaveAttribute("aria-current", "step");
    await expect(box(2)).toHaveClass(/done/);
    await expect(box(3)).not.toHaveClass(/done/);
    await expect(box(4)).toBeDisabled();

    await box(1).click();
    await expect(page.locator("[data-question='1']")).toBeVisible();
    await expect(page.locator("[data-question='1'] [data-option='1']")).toHaveAttribute("aria-checked", "true");
    await expect(box(1)).toHaveAttribute("aria-current", "step");

    await box(3).click();
    await expect(page.locator("[data-question='3']")).toBeVisible();
  });

  test("맨 앞 동그라미로 생년월일을 고치고 돌아오면 답은 그대로, 안 한 첫 문항으로", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, [0, 1]);
    const dot = page.locator("[data-q-about]");
    await expect(dot).toHaveAttribute("aria-label", UI.progressBirthLabel);
    await expect(dot).not.toHaveClass(/done/);
    await dot.click();
    await expect(page.locator("[data-view='about']")).toBeVisible();
    await page.locator("#about-date").fill(BIRTH_TEXT);
    await page.locator("[data-about-next]").click();
    await expect(page.locator("[data-question='2']")).toBeVisible();
    await expect(page.locator("[data-q-jump='1']")).toHaveClass(/done/);
    await expect(dot).toHaveClass(/done/);
  });
});

test.describe("답 고치기와 진행 안정", () => {
  test("앞 문항으로 돌아가 답을 바꾸면 바꾼 답으로 판정", async ({ page }) => {
    const before = Array.from({ length: QUESTION_COUNT }, () => 0);
    // 바꾸면 결과가 달라지는 (문항, 선택지)를 마지막 문항 앞에서 찾습니다.
    const change = MODEL.questions
      .slice(0, QUESTION_COUNT - 1)
      .flatMap((choices, question) => choices.map((_, option) => ({ question, option })))
      .find(({ question, option }) => {
        const after = before.map((answer, index) => (index === question ? option : answer));
        return judgeResolution(after, null).resultId !== judgeResolution(before, null).resultId;
      });
    if (!change) throw new Error("답 하나로 결과가 바뀌는 경우가 없음");
    const after = before.map((answer, index) => (index === change.question ? change.option : answer));

    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, before.slice(0, QUESTION_COUNT - 1));
    await page.locator(`[data-q-jump="${change.question}"]`).click();
    await page.locator(`[data-question="${change.question}"] [data-option="${change.option}"]`).click();
    await expect(page.locator(`[data-question="${change.question + 1}"]`)).toBeVisible();
    await page.locator(`[data-q-jump="${QUESTION_COUNT - 1}"]`).click();
    await page.locator(`[data-question="${QUESTION_COUNT - 1}"] [data-option="0"]`).click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judgeResolution(after, null).resultId)}`);
    expect(JSON.parse((await page.evaluate((key) => sessionStorage.getItem(key), `myungli-social:${TEST_ID}`)) ?? "{}")).toEqual({
      resultId: judgeResolution(after, null).resultId,
      answers: after,
    });
  });

  test("선택지를 빠르게 두 번 눌러도 한 문항만 넘어감", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await page.locator("[data-question='0'] [data-option='0']").dblclick();
    await expect(page.locator("[data-question='1']")).toBeVisible();
    await expect(page.locator("[data-q-jump='1']")).toHaveAttribute("aria-current", "step");
    await expect(page.locator("[data-q-jump='2']")).toBeDisabled();
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-question='1']")).toBeVisible();
  });

  test("자동 진행을 기다리는 동안 진행 칸으로 옮기면 그 문항에 머물고 건너뛰지 않음", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, [0]);
    await page.locator("[data-question='1'] [data-option='2']").click();
    await page.locator("[data-q-jump='0']").click();
    await expect(page.locator("[data-question='0']")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-question='0']")).toBeVisible();
    await page.locator("[data-q-jump='1']").click();
    await expect(page.locator("[data-question='1'] [data-option='2']")).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("[data-question='1'] .rq-opt").first()).toBeVisible();
    await expect(page.locator("[data-question='1'] .peel")).toHaveCount(0);
  });
});

test.describe("선택지 화살표 이동(두 테스트 공용 진행)", () => {
  for (const testId of ["new-year-resolution", "new-year-hobby"]) {
    test(`${testId}: 화살표로 초점만 옮기고 Tab 자리는 하나, Space로 고름`, async ({ page }) => {
      await page.goto(testRoutes(testId).testPath);
      await page.locator("[data-go='about']").click();
      await page.locator("[data-about-skip]").click();
      const options = page.locator("[data-question='0'] [data-option]");
      const count = await options.count();
      await expect(options.first()).toHaveAttribute("tabindex", "0");
      await expect(options.nth(1)).toHaveAttribute("tabindex", "-1");
      await options.first().focus();
      await page.keyboard.press("ArrowDown");
      await expect(options.nth(1)).toBeFocused();
      await expect(options.nth(1)).toHaveAttribute("tabindex", "0");
      await expect(options.first()).toHaveAttribute("tabindex", "-1");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await expect(options.nth(count - 1)).toBeFocused();
      await expect(options.nth(count - 1)).toHaveAttribute("aria-checked", "false");
      await page.keyboard.press("Space");
      await expect(options.nth(count - 1)).toHaveAttribute("aria-checked", "true");
      await expect(page.locator("[data-question='1']")).toBeVisible();
    });
  }
});

test.describe("생년월일 넣음", () => {
  test("일간의 올해 운 대상으로 판정하고, 생년월일이 어디에도 나가거나 남지 않음", async ({ page, context }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto(TEST_PATH);
    // 결과지까지 문서를 새로 읽지 않는지 보려고 표시를 남깁니다.
    await page.evaluate(() => Object.assign(window, { sameDocument: true }));
    await page.locator("[data-go='about']").click();
    await expect(page.locator("#about-date")).toHaveAttribute("aria-describedby", "about-error about-privacy");
    await page.locator("#about-date").fill(BIRTH_TEXT);
    await page.locator("#about-time").fill("20:06");
    await page.locator("[data-about-next]").click();
    const answers = MODEL.questions.map((choices, index) => index % choices.length);
    await answerAll(page, answers);

    const expected = judgeResolution(answers, birthChart()).resultId;
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
    expect(await page.evaluate(() => (window as unknown as { sameDocument?: boolean }).sameDocument)).toBe(true);

    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter(requestCarriesBirth).map((request) => request.url())).toEqual([]);
    expect(birthLeaks(page.url())).toBe(false);
    const stored = await page.evaluate(async () => ({
      local: JSON.stringify({ ...localStorage }),
      session: JSON.stringify({ ...sessionStorage }),
      databases: (await indexedDB.databases()).length,
    }));
    expect(stored.local).toBe("{}");
    expect(birthLeaks(stored.session)).toBe(false);
    expect(JSON.parse(stored.session)).toEqual({ [`myungli-social:${TEST_ID}`]: JSON.stringify({ resultId: expected, answers }) });
    expect(stored.databases).toBe(0);
    expect(await context.cookies()).toEqual([]);
  });

  test("없는 날짜는 칸 아래 오류 줄로 남고 문항으로 넘어가지 않음", async ({ page }) => {
    await startTest(page);
    await page.locator("#about-date").fill("1998.02.30");
    await page.locator("[data-about-next]").click();
    await expect(page.locator("#about-date")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#about-error")).toHaveText(UI.birthErrorInvalid);
    await expect(page.locator("[data-view='about']")).toBeVisible();
  });
});

test("움직임 줄이기에서도 고르면 다음 문항으로 넘어감", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startTest(page);
  await page.locator("[data-about-skip]").click();
  await answerAll(page, [0, 0]);
  await expect(page.locator("[data-question='2']")).toBeVisible();
  await expect(page.locator("[data-question='2'] h1")).toBeFocused();
});
