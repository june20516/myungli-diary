// social 신년 목표 테스트(#1472): 시작부터 결과 주소까지, 문항 진행 칸, 생년월일이 브라우저 밖이나 저장소로 나가지 않는지,
// 결과지 상태(내 결과의 판정 세 경우와 잠긴 칸, 새로 고침, 친구가 보냄, 기본)와 이미지 저장, 링크 보내기를 봅니다.
import { readFileSync } from "node:fs";
import { expect, test, type Page, type Request } from "@playwright/test";
import { STEM_PINYIN, computeChart } from "@myungli/saju";
import { wayEvidence } from "@myungli/quiz";
import { testRoutes } from "../social/src/config/routes.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { yearLuck } from "../social/src/tests/new-year-resolution/luck.ts";
import { MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { resolutionView, type ViewContent } from "../social/src/tests/new-year-resolution/view.ts";
import { fillCopy, slashLines } from "../social/src/text/josa.ts";
import { expectFirstScreenFontsPreloaded, expectNoShiftWhenFontsArrive, expectOnlyFirstScreenFontsBeforeLoad } from "./fonts.ts";
import { SOCIAL_URL } from "./playwright.config.ts";
import { gotoAfterStats, quizApiRequests, shownStats, stubQuizApi, unexpectedQuizRequests } from "./quiz-stats.ts";

const TEST_ID = "new-year-resolution";
const { testPath: TEST_PATH, resultPath, sharedResultPath } = testRoutes(TEST_ID);
const CONTENT = loadNewYearResolution();
/** v1 화면 계산 입력(구체 목표 없음, 같이 하기 칸 있음). */
const VIEW_CONTENT: ViewContent = { ...CONTENT, layout: "v1", goals: {} };
const UI = CONTENT.ui;
const QUESTION_COUNT = MODEL.questions.length;
/** 생년월일 1998-05-04 20:06이 어떤 꼴로든 새는지 찾는 조각. */
const BIRTH_TEXT = "1998.05.04";
const BIRTH_PATTERNS = [/1998/, /19980504/, /05\.04/, /0504/, /20:06/, /2006/];
const FIRST_ANSWERS = Array.from({ length: QUESTION_COUNT }, () => 0);

/** 문항 20개를 움직임과 함께 다 풀면(고른 뒤 0.65초 + 떼기 0.52초, 대기 1.9초) 30초 가까이 걸립니다. */
test.setTimeout(90_000);

// 에뮬레이터에는 server가 없어 참여 집계 API는 기본으로 실패(503)를 줍니다. 숫자를 보는 테스트만 page에 성공 응답을 겁니다.
test.beforeEach(async ({ context }) => {
  await stubQuizApi(context, null);
});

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

test("시작 화면: 숫자를 받지 못하면 버튼 아래 누적 참여자 줄 자리는 글자 없이 높이만 비워 둠", async ({ page }) => {
  await gotoAfterStats(page, TEST_PATH);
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

    test(`${testId}: 수정 키와 함께 누른 화살표(Alt+← 뒤로 가기 등)는 막지 않고 초점도 그대로`, async ({ page }) => {
      await page.goto(testRoutes(testId).testPath);
      await page.locator("[data-go='about']").click();
      await page.locator("[data-about-skip]").click();
      const options = page.locator("[data-question='0'] [data-option]");
      await options.first().focus();
      // 브라우저가 실제로 뒤로 가지 않도록 합성 이벤트로 보내고, dispatchEvent가 false면 preventDefault된 것입니다.
      const notPrevented = (modifier: "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | null) =>
        options.first().evaluate(
          (element, key) => element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true, ...(key ? { [key]: true } : {}) })),
          modifier,
        );
      for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"] as const) expect(await notPrevented(modifier)).toBe(true);
      await expect(options.first()).toBeFocused();
      expect(await notPrevented(null)).toBe(false);
      await expect(options.last()).toBeFocused();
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

    // 참여 집계: 자기 결과를 처음 볼 때 쓰기 한 번, 보내는 값은 테스트 id(주소)와 결과 id(본문)뿐(D148).
    await expect.poll(() => quizApiRequests(requests).filter((request) => request.method() === "POST").length).toBe(1);
    expect(unexpectedQuizRequests(requests, TEST_ID, expected)).toEqual([]);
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
    expect(JSON.parse(stored.session)).toEqual({ [`myungli-social:${TEST_ID}`]: JSON.stringify({ resultId: expected, answers }), [`myungli-social:${TEST_ID}:counted`]: "1" });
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

/** 같은 답에 생년월일 셋이 판정 세 경우를 냅니다(일간 丙: 사주가 주, 丁: 일치, 己: 응답이 주). 생년월일 없이는 mind-godsaeng. */
const CASE_ANSWERS = [0, 1, 2, 3, 0, 5, 0, 1, 1, 3, 1, 5, 4, 5, 4, 3, 2, 3, 2, 3];
const CASE_BIRTHS = { luck: "1990.01.01", match: "1990.01.02", answer: "1990.01.04" } as const;
const TAB_KEY = `myungli-social:${TEST_ID}`;

function chartOf(text: string) {
  const [year, month, day] = text.split(".").map(Number);
  const chart = computeChart({ calendar: "solar", year: year ?? 0, month: month ?? 0, day: day ?? 0, isLeapMonth: false, time: null });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

async function visibleStates(page: Page): Promise<string[]> {
  return page.locator("[data-resolution-result] [data-when]").evaluateAll((elements) => [...new Set(elements.filter((element) => !(element as HTMLElement).hidden).map((element) => (element as HTMLElement).dataset.when ?? ""))].sort());
}

/** 새로 고침과 같은 상태: 메모리는 비고 이 탭 기록만 있음. */
async function withTabRecord(page: Page, record: { resultId: string; answers: readonly number[] }): Promise<void> {
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [TAB_KEY, JSON.stringify(record)] as const);
}

async function finishWithBirth(page: Page, birth: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startTest(page);
  await page.locator("#about-date").fill(birth);
  await page.locator("[data-about-next]").click();
  await answerAll(page, CASE_ANSWERS);
}

test.describe("결과지: 내 결과(문항을 풀고 도착)", () => {
  for (const goalCase of ["answer", "luck", "match"] as const) {
    test(`생년월일 있음, ${goalCase}: 추천 목표, 같이 하기, 근거 답, 사주 칸이 판정대로`, async ({ page }) => {
      const chart = chartOf(CASE_BIRTHS[goalCase]);
      const judgement = judgeResolution(CASE_ANSWERS, chart);
      expect(judgement.goalCase).toBe(goalCase);
      const view = resolutionView(judgement, VIEW_CONTENT);
      await finishWithBirth(page, CASE_BIRTHS[goalCase]);
      await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judgement.resultId)}`);
      const pairOrMatch = goalCase === "match" ? "match" : "pair";
      await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine", pairOrMatch].sort());

      await expect(page.locator("[data-save-image]")).toBeVisible();
      await expect(page.locator(".band")).toBeHidden();
      await expect(page.locator(".me-too")).toBeHidden();
      await expect(page.locator("[data-style-title]")).toHaveText(UI.styleTitleMine);
      if (view.goals.kind === "match") {
        await expect(page.locator("[data-match-name]")).toHaveText(view.goals.target.name);
        await expect(page.locator("[data-match-line]")).toHaveText(view.goals.line);
        await expect(page.locator("[data-weave-line]")).toBeHidden();
      } else {
        for (const [index, card] of [view.goals.first, view.goals.second].entries()) {
          await expect(page.locator(`[data-goal="${index}"] [data-goal-name]`)).toHaveText(card.target.name);
          await expect(page.locator(`[data-goal="${index}"] [data-goal-seal]`)).toBeVisible({ visible: card.luck });
        }
        await expect(page.locator("[data-weave-line]")).toHaveText(view.weaveLine ?? "");
      }
      await expect(page.locator("[data-evidence] li")).toHaveCount(wayEvidence(MODEL, CASE_ANSWERS, judgement.way).length);

      const year = CONTENT.year[STEM_PINYIN[chart.dayStem]];
      await expect(page.locator("[data-day-label]")).toHaveText(fillCopy(UI.dayLabel, { stem: year.stem }));
      await expect(page.locator("[data-ten-god]")).toHaveText([year.ding, year.ji]);
      const targetName = (id: string) => CONTENT.targets.find((target) => target.id === id)?.name ?? "";
      await expect(page.locator("[data-luck-target]")).toHaveText(yearLuck(chart.dayStem).targets.map(targetName));
      await expect(page.locator("[data-year-text]")).toHaveText(slashLines(year.text).join(""));
      await expect(page.locator("[data-bars] .bar")).toHaveCount(view.bars.length);
      await expect(page.locator("[data-bars] .bar-value")).toHaveText(view.bars.map((bar) => (bar.answer + bar.bonus).toFixed(2)));
      await expect(page.locator("[data-bars] .bar-bonus")).toHaveCount(view.bars.filter((bar) => bar.bonus > 0).length);
      // 막대 길이: 응답 점수만큼 채우고, 사주 가점은 그 끝에서 가점만큼 덧칠
      const drawn = await page.locator("[data-bars] .bar-track").evaluateAll((tracks) =>
        tracks.map((track) => {
          const box = track.getBoundingClientRect();
          const part = (selector: string) => {
            const rect = track.querySelector(selector)?.getBoundingClientRect();
            return rect ? { left: (rect.left - box.left) / box.width, width: rect.width / box.width } : null;
          };
          return { fill: part(".bar-fill"), bonus: part(".bar-bonus") };
        }),
      );
      for (const [index, bar] of view.bars.entries()) {
        expect(drawn[index]?.fill?.width).toBeCloseTo(bar.answer, 2);
        if (bar.bonus > 0) {
          expect(drawn[index]?.bonus?.left).toBeCloseTo(bar.answer, 2);
          expect(drawn[index]?.bonus?.width).toBeCloseTo(bar.bonus, 2);
        } else {
          expect(drawn[index]?.bonus).toBeNull();
        }
      }
      await expect(page.locator("[data-bar-legend]")).toBeVisible({ visible: goalCase !== "match" });
      await expect(page.locator("[data-why]")).toHaveText(view.whyLine ?? "");
    });
  }

  test("생년월일 없음: 사주 표시 없는 1위, 2위와 잠긴 칸, 같은 결과로 다시 판정하면 그 자리에서 사주 칸", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, CASE_ANSWERS);
    const judgement = judgeResolution(CASE_ANSWERS, null);
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judgement.resultId)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth", "pair"]);
    await expect(page.locator("[data-goal-seal]:visible")).toHaveCount(0);
    await expect(page.locator(".lock-title")).toHaveText(UI.lockTitle);

    await page.locator("#again-date").fill(CASE_BIRTHS.answer);
    await page.locator("[data-rejudge]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judgement.resultId)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine", "pair"]);
    await expect(page.locator("[data-luck-title]")).toBeFocused();
    await expect(page.locator("[data-goal='1'] [data-goal-seal]")).toBeVisible();
  });
});

test.describe("결과지: 새로 고침과 잠긴 칸", () => {
  test("탭 기록만 있으면 내 결과와 잠긴 칸, 사주가 주였던 결과는 그 대상이 1위", async ({ page }) => {
    const luck = judgeResolution(CASE_ANSWERS, chartOf(CASE_BIRTHS.luck));
    const answersOnly = judgeResolution(CASE_ANSWERS, null);
    expect(luck.resultId).not.toBe(answersOnly.resultId);
    await withTabRecord(page, { resultId: luck.resultId, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(luck.resultId));
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth", "pair"]);
    const name = (id: string) => CONTENT.targets.find((target) => target.id === id)?.name ?? "";
    await expect(page.locator("[data-goal-name]")).toHaveText([name(luck.main), name(answersOnly.main)]);
    await expect(page.locator("[data-goal-seal]:visible")).toHaveCount(0);

    // 같은 생년월일로 다시 판정하면 결과가 같아 그 자리에서 도장과 사주 칸
    await page.locator("#again-date").fill(CASE_BIRTHS.luck);
    await page.locator("[data-rejudge]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(luck.resultId)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine", "pair"]);
    await expect(page.locator("[data-luck-title]")).toBeFocused();
    await expect(page.locator("[data-goal-name]")).toHaveText([name(luck.main), name(luck.side ?? "")]);
    await expect(page.locator("a.press[href*='/get']")).toHaveAttribute("href", "https://myungli-diary.app/get?c=new-year-resolution&lang=ko");
    await expect(page.locator("[data-goal='0'] [data-goal-seal]")).toBeVisible();
    await expect(page.locator("[data-goal='1'] [data-goal-seal]")).toBeHidden();
    await expect(page.locator("[data-why]")).toHaveText(resolutionView(luck, VIEW_CONTENT).whyLine ?? "");
  });

  test("탭 기록의 결과 id와 답이 맞지 않으면(조작) 기본", async ({ page }) => {
    const answersOnly = judgeResolution(CASE_ANSWERS, null);
    const otherWay = MODEL.ways.find((way) => way !== answersOnly.way) ?? "";
    const tampered = `${answersOnly.main}-${otherWay}`;
    await withTabRecord(page, { resultId: tampered, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(tampered));
    await expect.poll(() => visibleStates(page)).toEqual(["start"]);
    await expect(page.locator("[data-save-image]")).toBeHidden();
  });

  test("잠긴 칸에 생년월일을 넣어 결과가 바뀌면 새 주소의 내 결과(사주 칸), 뒤로 가면 앞 결과는 기본", async ({ page }) => {
    const before = judgeResolution(CASE_ANSWERS, null).resultId;
    const after = judgeResolution(CASE_ANSWERS, chartOf(CASE_BIRTHS.luck)).resultId;
    await withTabRecord(page, { resultId: before, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(before));
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth", "pair"]);
    await page.locator("#again-date").fill("1990.02.30");
    await page.locator("[data-rejudge]").click();
    await expect(page.locator("#again-error")).toHaveText(UI.birthErrorInvalid);
    await page.locator("#again-date").fill(CASE_BIRTHS.luck);
    await page.locator("[data-rejudge]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(after)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine", "pair"]);
    await expect(page.locator("[data-goal='0'] [data-goal-seal]")).toBeVisible();
    expect(page.url()).not.toMatch(/1990|0101/);
    expect(JSON.parse((await page.evaluate((key) => sessionStorage.getItem(key), TAB_KEY)) ?? "{}")).toEqual({ resultId: after, answers: CASE_ANSWERS });
    await page.goBack();
    await expect(page).toHaveURL(`${SOCIAL_URL}${resultPath(before)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["start"]);
  });

  // 공유 표시 주소로 엽니다: 답 검사가 기록을 걸러야 친구가 보냄이 되고, 검사가 빠져 판정이 throw하면 기본에 머뭅니다.
  const malformedAnswers: readonly (readonly [string, readonly number[]])[] = [
    ["답이 20개가 아님", CASE_ANSWERS.slice(1)],
    ["선택지 번호가 범위 밖", [...CASE_ANSWERS.slice(0, -1), 99]],
  ];
  for (const [label, answers] of malformedAnswers) {
    test(`탭 기록이 지금 문항과 맞지 않으면(${label}) 기록 없음으로 보고 친구가 보냄, 예외 없음`, async ({ page }) => {
      const errors: Error[] = [];
      page.on("pageerror", (error) => errors.push(error));
      const resultId = judgeResolution(CASE_ANSWERS, null).resultId;
      await withTabRecord(page, { resultId, answers });
      await page.goto(sharedResultPath(resultId));
      await expect.poll(() => visibleStates(page)).toEqual(["shared", "start"]);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("참여 숫자(D148)", () => {
  const RESULT_IDS = CONTENT.results.map((result) => result.id);
  const [SHOWN = "", RARE = ""] = RESULT_IDS;
  const COUNT = fillCopy(UI.statCount, { n: "123,456" });

  test("집계가 표시 기준을 넘으면 시작 화면 누적 줄, 사진 위 비율 스티커(반올림, 1% 미만), 나도 해 보기 아래 누적 줄", async ({ page }) => {
    await stubQuizApi(page, shownStats(RESULT_IDS, SHOWN, RARE));
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto(TEST_PATH);
    await expect(page.locator("[data-view='start'] [data-participant-count]")).toHaveText(COUNT);

    await page.goto(sharedResultPath(SHOWN));
    await expect(page.locator(".result-photo [data-result-share]")).toHaveText(fillCopy(UI.statShare, { n: 10 }));
    await expect(page.locator("[data-when='start'] [data-participant-count]")).toHaveText(COUNT);
    await page.goto(resultPath(RARE));
    await expect(page.locator("[data-result-share]")).toHaveText(UI.statShareRare);
    // 시작 화면, 친구가 보낸 결과, 기본 결과 주소는 세지 않습니다(읽기만).
    expect(quizApiRequests(requests).filter((request) => request.method() === "POST")).toEqual([]);
  });

  test("받기가 실패하거나 표시 기준 미만이면 스티커와 나도 해 보기 아래 줄을 그리지 않음", async ({ page }) => {
    await gotoAfterStats(page, resultPath(SHOWN));
    await expect(page.locator("[data-result-share]")).toBeHidden();
    await expect(page.locator("[data-when='start'] [data-participant-count]")).toBeHidden();

    await stubQuizApi(page, { total: 999, displayThreshold: 1000, results: RESULT_IDS.map((id) => ({ id, count: id === SHOWN ? 999 : 0 })) });
    await gotoAfterStats(page, sharedResultPath(SHOWN));
    await expect(page.locator("[data-result-share]")).toBeHidden();
    await expect(page.locator("[data-when='start'] [data-participant-count]")).toBeHidden();
    await gotoAfterStats(page, TEST_PATH);
    await expect(page.locator("[data-view='start'] [data-participant-count]")).toHaveText("");
  });
});

test.describe("결과지: 남의 결과", () => {
  test("공유 표시 주소로 바로 오면 친구가 보냄: 맨 위 띠, 나도 해 보기, 내 결과 칸 없음", async ({ page }) => {
    await page.goto(sharedResultPath("body-proof"));
    await expect.poll(() => visibleStates(page)).toEqual(["shared", "start"]);
    await expect(page.locator(".band")).toHaveText(UI.sharedBand);
    await expect(page.locator("[data-save-image]")).toBeHidden();
    await expect(page.locator("[data-style-title]")).toHaveText(UI.styleTitleOther);
    await expect(page.locator(".me-too a")).toHaveAttribute("href", TEST_PATH);
    await expect(page.locator(".again")).toBeHidden();
  });

  test("공유 표시 없는 주소는 기본(띠 없음)", async ({ page }) => {
    await page.goto(resultPath("body-proof"));
    await expect.poll(() => visibleStates(page)).toEqual(["start"]);
    await expect(page.locator(".band")).toBeHidden();
  });
});

test.describe("결과지: JS 없이와 새 탭", () => {
  test("JS 없이도 결과 이름, 장면, 1월 첫 주, 메이트가 보이고 og:image는 200 PNG 1200x630", async ({ browser, request }) => {
    const result = CONTENT.results.find((entry) => entry.id === "body-proof");
    if (!result) throw new Error("body-proof 결과가 없음");
    if (result.mates === null) throw new Error("v1 body-proof에 메이트가 없음");
    const mateNames = result.mates.map((id) => CONTENT.results.find((entry) => entry.id === id)?.name ?? "");
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${SOCIAL_URL}${sharedResultPath(result.id)}`);
    await expect(page.locator(".result-name h1")).toHaveText(result.name);
    await expect(page.locator(".result-name h1")).toBeVisible();
    await expect(page.locator(".result-name p")).toHaveText(result.scene);
    await expect(page.locator(".result-name p")).toBeVisible();
    await expect(page.locator(".first-step p")).toHaveText(result.first);
    await expect(page.locator(".first-step")).toBeVisible();
    await expect(page.locator(".pal")).toHaveCount(2);
    for (const index of [0, 1]) await expect(page.locator(".pal").nth(index)).toBeVisible();
    for (const [index, name] of mateNames.entries()) await expect(page.locator(".pal").nth(index)).toContainText(name);
    const ogImage = await page.locator("meta[property='og:image']").getAttribute("content");
    expect(ogImage).toBe(`${SOCIAL_URL}${resultPath(result.id)}og.png`);
    const response = await request.get(ogImage ?? "");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    await context.close();
  });

  // withTabRecord는 첫 탭(page)에만 걸고, 새 탭(context.newPage)은 sessionStorage가 따로라 탭 기록 없이 열립니다.
  test("내 결과를 본 같은 주소도 탭 기록 없는 새 탭에서 공유 표시 없이 열면 기본", async ({ page, context }) => {
    const resultId = judgeResolution(CASE_ANSWERS, null).resultId;
    await withTabRecord(page, { resultId, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(resultId));
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth", "pair"]);
    const otherTab = await context.newPage();
    await otherTab.goto(resultPath(resultId));
    await expect.poll(() => visibleStates(otherTab)).toEqual(["start"]);
    await expect(otherTab.locator(".band")).toBeHidden();
  });
});

test.describe("결과지: 저장과 보내기", () => {
  test("이미지 저장은 1080x1920 PNG(공유 시트가 없으면 내려받기)", async ({ page }) => {
    const resultId = judgeResolution(CASE_ANSWERS, null).resultId;
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await withTabRecord(page, { resultId, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(resultId));
    const downloading = page.waitForEvent("download");
    await page.locator("[data-save-image]").click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(`2027-${resultId}.png`);
    const png = readFileSync(await download.path());
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
    await expect(page.locator("[data-save-status]")).toHaveText(UI.savedNotice);
  });

  test("공유 시트가 파일을 받으면 PNG 파일을 넘기고 저장 알림", async ({ page }) => {
    const resultId = judgeResolution(CASE_ANSWERS, null).resultId;
    await page.addInitScript(() => {
      const shared: { name: string; type: string; size: number }[] = [];
      Object.assign(window, { sharedFiles: shared });
      Object.defineProperty(navigator, "canShare", { value: (data: ShareData) => (data.files?.length ?? 0) > 0, configurable: true });
      Object.defineProperty(navigator, "share", {
        value: async (data: ShareData) => {
          for (const file of data.files ?? []) shared.push({ name: file.name, type: file.type, size: file.size });
        },
        configurable: true,
      });
    });
    await withTabRecord(page, { resultId, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(resultId));
    let downloaded = false;
    page.on("download", () => {
      downloaded = true;
    });
    await page.locator("[data-save-image]").click();
    await expect(page.locator("[data-save-status]")).toHaveText(UI.savedNotice);
    const files = await page.evaluate(() => (window as unknown as { sharedFiles: { name: string; type: string; size: number }[] }).sharedFiles);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({ name: `2027-${resultId}.png`, type: "image/png" });
    expect(files[0]?.size).toBeGreaterThan(0);
    expect(downloaded).toBe(false);
  });

  test("메이트 신청이 복사하는 글은 shareText와 공유 표시 주소, 안 되면 실패 알림", async ({ page, context }) => {
    const resultId = judgeResolution(CASE_ANSWERS, null).resultId;
    const name = CONTENT.results.find((result) => result.id === resultId)?.name ?? "";
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await withTabRecord(page, { resultId, answers: CASE_ANSWERS });
    await page.goto(sharedResultPath(resultId));
    await page.locator("[data-share]").click();
    await expect(page.locator("[data-share-status]")).toHaveText(UI.linkCopiedNotice);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${fillCopy(UI.shareText, { name })} ${SOCIAL_URL}${sharedResultPath(resultId)}`);

    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) }, configurable: true }));
    await page.locator("[data-share]").click();
    await expect(page.locator("[data-share-status]")).toHaveText(UI.linkFailed);
  });
});

test.describe("결과지 움직임", () => {
  test("등장 효과 뒤에도 결과지가 화면 폭을 넘지 않음(휴대폰에서 옆으로 밀리거나 축소되지 않음)", async ({ page }) => {
    await page.goto(resultPath("work-routine"));
    await expect(page.locator(".result-name")).toHaveClass(/\bgo\b/);
    // 기울어진 사진과 테이프의 등장 효과가 끝날 때까지 기다린 뒤 잽니다.
    await page.waitForTimeout(2500);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.client);
    expect(widths.inner).toBe(widths.client);
  });

  test("아래 칸은 화면에 들어올 때 붙고, 움직임 줄이기면 바로 보임", async ({ page }) => {
    const opacity = (selector: string) => page.locator(selector).evaluate((element) => Number(getComputedStyle(element).opacity));
    await page.goto(resultPath("body-proof"));
    await expect(page.locator("[data-resolution-result]")).toHaveAttribute("data-reveal", "");
    await expect(page.locator(".result-name")).toHaveClass(/\bgo\b/);
    await expect(page.locator(".me-too")).not.toHaveClass(/\bgo\b/);
    expect(await opacity(".me-too")).toBe(0);
    await page.locator(".me-too").scrollIntoViewIfNeeded();
    await expect(page.locator(".me-too")).toHaveClass(/\bgo\b/);
    await expect.poll(() => opacity(".me-too")).toBe(1);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    expect(await opacity(".me-too")).toBe(1);
    expect(await opacity(".result-name")).toBe(1);
  });
});

test.describe("첫 화면 글꼴(#1576)", () => {
  const RESULT_ID = CONTENT.results[0]?.id ?? "";

  test("시작과 결과 첫 화면 글자의 웹 글꼴을 모두, 그것만 preload", async ({ page }) => {
    await expectFirstScreenFontsPreloaded(page, TEST_PATH, true);
    await expectFirstScreenFontsPreloaded(page, resultPath(RESULT_ID), true);
  });

  test("열 때는 페이지 글자만 담은 첫 화면 글꼴만 받고, 사이트 전체 글꼴은 load 뒤에", async ({ page }) => {
    await expectOnlyFirstScreenFontsBeforeLoad(page, TEST_PATH);
    await expectOnlyFirstScreenFontsBeforeLoad(page, resultPath(RESULT_ID));
  });

  test("글꼴이 늦게 와도 시작 제목(손글씨)과 단추가 움직이지 않음", async ({ page }) => {
    await expectNoShiftWhenFontsArrive(page, TEST_PATH, ".rstart h1", [".rstart [data-go='about']"]);
  });

  test("글꼴이 늦게 와도 결과 이름이 움직이지 않음", async ({ page }) => {
    await expectNoShiftWhenFontsArrive(page, resultPath(RESULT_ID), "main.resolution h1", [".result-head p"]);
  });
});
