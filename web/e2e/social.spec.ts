// social 신년 취미 테스트(#1418). 생년월일이 브라우저 밖이나 저장소로 나가지 않는지, 결과지 상태가 맞는지 봅니다.
import { expect, test, type Page, type Request } from "@playwright/test";
import { computeChart, weakestElement } from "@myungli/saju";
import { judge } from "@myungli/quiz";
import { testRoutes } from "../social/src/config/routes.ts";
import { SOCIAL_LANG, appLink } from "../social/src/config/site.ts";
import { TEST_ID } from "../social/src/tests/new-year-hobby/client-data.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { MODEL } from "../social/src/tests/new-year-hobby/model.ts";
import { fillCopy } from "../social/src/text/josa.ts";
import { expectFirstScreenFontsPreloaded, expectNoShiftWhenFontsArrive, expectOnlyFirstScreenFontsBeforeLoad } from "./fonts.ts";
import { SOCIAL_URL } from "./playwright.config.ts";
import { gotoAfterStats, quizApiRequests, shownStats, stubQuizApi, unexpectedQuizRequests } from "./quiz-stats.ts";

const { testPath: TEST_PATH, resultPath, sharedResultPath } = testRoutes("new-year-hobby");
const UI = loadNewYearHobby().ui;
const QUESTION_COUNT = MODEL.questions.length;
/** 생년월일 1998-05-04 20:06이 어떤 꼴로든 새는지 찾는 조각. */
const BIRTH_TEXT = "1998.05.04";
const BIRTH_PATTERNS = [/1998/, /19980504/, /05\.04/, /0504/, /20:06/, /2006/];
const FIRST_ANSWERS = Array.from({ length: QUESTION_COUNT }, () => 0);

function birthLeaks(text: string): boolean {
  return BIRTH_PATTERNS.some((pattern) => pattern.test(text));
}

/** 요청에서 값이 실릴 수 있는 곳: 쿼리, 해시, 본문, 정적 파일(해시 이름)이 아닌 경로. */
function requestCarriesBirth(request: Request): boolean {
  const url = new URL(request.url());
  const isAsset = url.pathname.startsWith("/_astro/") || url.pathname.startsWith("/fonts/");
  return birthLeaks(`${url.search}${url.hash}${isAsset ? "" : url.pathname}`) || birthLeaks(request.postData() ?? "");
}

// 에뮬레이터에는 server가 없어 참여 집계 API는 기본으로 실패(503)를 줍니다. 숫자를 보는 테스트만 page에 성공 응답을 겁니다.
test.beforeEach(async ({ context }) => {
  await stubQuizApi(context, null);
});

async function startTest(page: Page, query = ""): Promise<void> {
  await page.goto(`${TEST_PATH}${query}`);
  await page.locator("[data-go='about']").click();
}

async function answerAll(page: Page, answers: readonly number[]): Promise<void> {
  for (const [index, answer] of answers.entries()) {
    const question = page.locator(`[data-question="${index}"]`);
    await expect(question).toBeVisible();
    await question.locator(`[data-option="${answer}"]`).click();
  }
}

async function visibleStates(page: Page): Promise<string[]> {
  return page.locator("[data-when]").evaluateAll((elements) => [...new Set(elements.filter((element) => !(element as HTMLElement).hidden).map((element) => (element as HTMLElement).dataset.when ?? ""))].sort());
}

test.describe("생년월일 건너뜀", () => {
  test("답만으로 판정, 사주 칸은 입력 권유, 남은 답으로 다시 판정", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    const expected = judge(MODEL, FIRST_ANSWERS, null).resultId;
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);

    const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
    if (!chart.ok) throw new Error(chart.error);
    const rejudged = judge(MODEL, FIRST_ANSWERS, weakestElement(chart.chart.elements)).resultId;
    await page.locator("#again-date").fill(BIRTH_TEXT);
    await page.locator("#again-time").fill("20:06");
    await page.locator("[data-rejudge]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(rejudged)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine"]);
  });

  test("다시 판정해 결과가 바뀐 뒤 뒤로 가기로 앞 결과를 열면 기본(띠 없음)", async ({ page }) => {
    // 이 답과 생년월일은 사주를 섞으면 결과가 바뀝니다(아래에서 먼저 확인).
    const answers = MODEL.questions.map((question, index) => index % question.choices.length);
    const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
    if (!chart.ok) throw new Error(chart.error);
    const before = judge(MODEL, answers, null).resultId;
    const after = judge(MODEL, answers, weakestElement(chart.chart.elements)).resultId;
    expect(after).not.toBe(before);

    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, answers);
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(before)}`);
    await page.locator("#again-date").fill(BIRTH_TEXT);
    await page.locator("#again-time").fill("20:06");
    await page.locator("[data-rejudge]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(after)}`);
    await page.goBack();
    await expect(page).toHaveURL(`${SOCIAL_URL}${resultPath(before)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["start"]);
  });
});

test.describe("문항 진행 칸", () => {
  test("답한 칸은 채우고 지금 칸 표시, 답한 문항과 다음 칸까지 앞뒤로 옮겨 감", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, [0, 1, 2]);
    const box = (index: number) => page.locator(`[data-q-jump="${index}"]`);
    await expect(page.locator("[data-question='3']")).toBeVisible();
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

test.describe("생년월일 넣음", () => {
  test("오행 도장이 공용 모듈 값의 소수 한 자리이고, 생년월일이 어디에도 나가거나 남지 않음", async ({ page, context }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto(TEST_PATH);
    // 결과지까지 문서를 새로 읽지 않는지 보려고 표시를 남깁니다.
    await page.evaluate(() => Object.assign(window, { sameDocument: true }));
    await page.locator("[data-go='about']").click();
    await page.locator("#about-date").fill(BIRTH_TEXT);
    await page.locator("#about-time").fill("20:06");
    await page.locator("[data-about-next]").click();
    const answers = Array.from({ length: QUESTION_COUNT }, (_, index) => index % 2);
    await answerAll(page, answers);

    const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: { hour: 20, minute: 6 } });
    if (!chart.ok) throw new Error(chart.error);
    const expected = judge(MODEL, answers, weakestElement(chart.chart.elements)).resultId;
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(expected)}`);
    await expect.poll(() => visibleStates(page)).toEqual(["birth", "mine"]);
    expect(await page.evaluate(() => (window as unknown as { sameDocument?: boolean }).sameDocument)).toBe(true);

    const values = Object.values(chart.chart.elements).map((weight) => (Math.round(weight * 10 + 1e-9) / 10).toFixed(1));
    await expect(page.locator("[data-stamps] .stamp small")).toHaveText(values);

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
    expect(JSON.parse(stored.session)).toEqual({ "myungli-social:new-year-hobby": JSON.stringify({ resultId: expected, answers }), "myungli-social:new-year-hobby:counted": "1" });
    expect(stored.databases).toBe(0);
    expect(await context.cookies()).toEqual([]);
  });

  test("네트워크 없이도 사주를 계산하고 판정", async ({ page, context }) => {
    await startTest(page);
    await page.locator("#about-date").fill(BIRTH_TEXT);
    await context.setOffline(true);
    await page.locator("[data-about-next]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect(page.locator("[data-view='wait']")).toBeVisible();
    const record = await page.evaluate(() => sessionStorage.getItem("myungli-social:new-year-hobby"));
    await context.setOffline(false);
    const chart = computeChart({ calendar: "solar", year: 1998, month: 5, day: 4, isLeapMonth: false, time: null });
    if (!chart.ok) throw new Error(chart.error);
    expect(JSON.parse(record ?? "{}")).toEqual({ resultId: judge(MODEL, FIRST_ANSWERS, weakestElement(chart.chart.elements)).resultId, answers: FIRST_ANSWERS });
  });

  test("음력 윤달을 받아 공용 모듈 값으로 판정", async ({ page }) => {
    await startTest(page);
    await expect(page.locator("#about-leap")).toBeHidden();
    await page.locator("#about-date").fill("2020.04.15");
    await page.locator("[data-view='about'] input[value='lunar']").check();
    await page.locator("#about-leap").check();
    await page.locator("[data-about-next]").click();
    await answerAll(page, FIRST_ANSWERS);
    const chart = computeChart({ calendar: "lunar", year: 2020, month: 4, day: 15, isLeapMonth: true, time: null });
    if (!chart.ok) throw new Error(chart.error);
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judge(MODEL, FIRST_ANSWERS, weakestElement(chart.chart.elements)).resultId)}`);
  });

  test("없는 날짜, 그해 음력에 없는 날짜, 범위 밖은 칸 아래 오류 줄로 남고 문항으로 넘어가지 않음", async ({ page }) => {
    await startTest(page);
    const date = page.locator("#about-date");
    const error = page.locator("#about-error");
    await expect(date).toHaveAttribute("aria-describedby", "about-error about-privacy");

    await date.fill("1998.02.30");
    await page.locator("[data-about-next]").click();
    await expect(date).toHaveAttribute("aria-invalid", "true");
    await expect(error).toHaveText(UI.birthErrorInvalid);
    await expect(page.locator("[data-view='about']")).toBeVisible();

    await date.fill("2021.04.01");
    await expect(error).toHaveText("");
    await page.locator("[data-view='about'] input[value='lunar']").check();
    await page.locator("#about-leap").check();
    await page.locator("[data-about-next]").click();
    await expect(error).toHaveText(UI.birthErrorNoLunar);

    await page.locator("[data-view='about'] input[value='solar']").check();
    await expect(page.locator("#about-leap")).toBeHidden();
    await date.fill("1911.12.31");
    await page.locator("[data-about-next]").click();
    await expect(error).toHaveText(UI.birthErrorRange);
    await expect(page.locator("[data-view='about']")).toBeVisible();
  });
});

test.describe("결과지 상태는 기본 위에 얹음", () => {
  test("새로 고침은 띠 없이 내 결과, 사주 칸은 입력 권유", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
    await page.reload();
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
  });

  test("내 결과에서 같이 할 친구 폴라로이드로 넘어가면 기본", async ({ page }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
    const friend = page.locator(".pols:not(.duo) a.pol").first();
    const href = await friend.getAttribute("href");
    await friend.click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${href ?? ""}`);
    await expect.poll(() => visibleStates(page)).toEqual(["start"]);
    await expect(page.locator("[data-visitor-start]")).toHaveAttribute("href", TEST_PATH);
  });

  test("탭을 닫았다 같은 주소(공유 표시 없음)를 열면 기본: 띠, 저장 줄, 다시 하기 없음", async ({ page, context }) => {
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    const resultId = judge(MODEL, FIRST_ANSWERS, null).resultId;
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto(resultPath(resultId));
    await expect.poll(() => visibleStates(reopened)).toEqual(["start"]);
    await expect(reopened.locator("[data-save-image]")).toBeHidden();
    await expect(reopened.locator(".band")).toBeHidden();
  });

  test("공유 표시가 있는 주소는 친구가 보냄: 띠, 나도 해 보기는 친구 링크", async ({ page }) => {
    await page.goto(sharedResultPath("coding"));
    await expect.poll(() => visibleStates(page)).toEqual(["shared", "start"]);
    await expect(page.locator(".band")).toHaveText(UI.sharedBand);
    await expect(page.locator("[data-save-image]")).toBeHidden();
    await page.locator("[data-visitor-start]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${TEST_PATH}?with=coding`);
  });
});

test.describe("참여 숫자(D148)", () => {
  const RESULT_IDS = loadNewYearHobby().results.map((result) => result.id);
  const COUNT = fillCopy(UI.statCount, { n: "123,456" });

  test("집계가 표시 기준을 넘으면 시작 화면 누적 줄, 결과 비율 스티커(반올림, 1% 미만), 나도 해 보기 아래 누적 줄", async ({ page }) => {
    await stubQuizApi(page, shownStats(RESULT_IDS, "hiking", "camping"));
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto(TEST_PATH);
    await expect(page.locator("[data-view='start'] [data-participant-count]")).toHaveText(COUNT);

    await page.goto(sharedResultPath("hiking"));
    await expect(page.locator("[data-result-share]")).toHaveText(fillCopy(UI.statShare, { n: 10 }));
    await expect(page.locator("[data-when='start'] [data-participant-count]")).toHaveText(COUNT);
    await page.goto(resultPath("camping"));
    await expect(page.locator("[data-result-share]")).toHaveText(UI.statShareRare);
    // 시작 화면, 친구가 보낸 결과, 기본 결과 주소는 세지 않습니다(읽기만).
    expect(quizApiRequests(requests).filter((request) => request.method() === "POST")).toEqual([]);
  });

  test("받기가 실패하거나 표시 기준 미만이면 칸을 그리지 않음(쓰기 실패도 화면은 그대로)", async ({ page }) => {
    await gotoAfterStats(page, TEST_PATH);
    await expect(page.locator("[data-view='start'] [data-participant-count]")).toBeHidden();
    await page.locator("[data-go='about']").click();
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
    await expect(page.locator("[data-result-share]")).toBeHidden();

    // 내 결과가 아닌 다른 결과를 친구가 보낸 주소로 엽니다.
    const mine = judge(MODEL, FIRST_ANSWERS, null).resultId;
    const other = RESULT_IDS.find((id) => id !== mine) ?? "";
    await stubQuizApi(page, { total: 999, displayThreshold: 1000, results: RESULT_IDS.map((id) => ({ id, count: id === other ? 999 : 0 })) });
    await gotoAfterStats(page, sharedResultPath(other));
    await expect.poll(() => visibleStates(page)).toEqual(["shared", "start"]);
    await expect(page.locator("[data-result-share]")).toBeHidden();
    await expect(page.locator("[data-when='start'] [data-participant-count]")).toBeHidden();
  });
});

test.describe("친구 링크", () => {
  test("?with=로 와서 마치면 친구와 나 칸", async ({ page }) => {
    await startTest(page, "?with=coding");
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect(page).toHaveURL(`${SOCIAL_URL}${sharedResultPath(judge(MODEL, FIRST_ANSWERS, null).resultId, "coding")}`);
    await expect.poll(() => visibleStates(page)).toEqual(["friend", "mine", "nobirth"]);
    await expect(page.locator("[data-percent]")).toHaveText(/^\d{1,2}$/);
    await expect(page.locator("[data-pair-line]")).not.toBeEmpty();
    await expect(page.locator("[data-friend-link]")).toHaveAttribute("href", `${TEST_PATH}result/coding/`);
  });

  test("모르는 ?with= 값은 무시", async ({ page }) => {
    await startTest(page, "?with=unknown");
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await expect.poll(() => visibleStates(page)).toEqual(["mine", "nobirth"]);
  });
});

test.describe("공유 그림", () => {
  test("JS 없이도 결과 이름과 한 줄, og:image는 1200x630 PNG", async ({ browser, request }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${SOCIAL_URL}${TEST_PATH}result/knitting/`);
    await expect(page.locator(".bigpol b")).toHaveText("뜨개질");
    await expect(page.locator(".bigpol figcaption span")).not.toBeEmpty();
    const ogImage = await page.locator("meta[property='og:image']").getAttribute("content");
    expect(ogImage).toBe(`${SOCIAL_URL}${TEST_PATH}result/knitting/og.png`);
    const response = await request.get(ogImage ?? "");
    expect(response.status()).toBe(200);
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    await context.close();
  });

  test("이미지 저장은 1080x1920 PNG(공유 시트가 없으면 내려받기)", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    const downloading = page.waitForEvent("download");
    await page.locator("[data-save-image]").click();
    const download = await downloading;
    const path = await download.path();
    const { readFileSync } = await import("node:fs");
    const png = readFileSync(path);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
    await expect(page.locator("[data-save-status]")).not.toBeEmpty();
  });

  test("같이 하자고 보내기가 공유 시트도 클립보드도 안 되면 실패 알림", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) }, configurable: true });
    });
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await page.locator("[data-share]").click();
    await expect(page.locator("[data-share-status]")).toHaveText(UI.linkFailed);
  });

  test("같이 하자고 보내기가 복사하는 글에 공유 표시 주소가 붙음", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await startTest(page);
    await page.locator("[data-about-skip]").click();
    await answerAll(page, FIRST_ANSWERS);
    await page.locator("[data-share]").click();
    await expect(page.locator("[data-share-status]")).toHaveText(UI.linkCopiedNotice);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const resultId = judge(MODEL, FIRST_ANSWERS, null).resultId;
    const hobby = loadNewYearHobby().results.find((result) => result.id === resultId)?.name ?? "";
    expect(copied).toBe(`${UI.shareText.replace("{hobby}", hobby)} ${SOCIAL_URL}${sharedResultPath(resultId)}`);
  });
});

test.describe("첫 화면 글꼴(#1576)", () => {
  const RESULT_ID = loadNewYearHobby().results[0]?.id ?? "";

  test("시작과 결과 첫 화면 글자의 웹 글꼴을 모두, 그것만 preload", async ({ page }) => {
    await expectFirstScreenFontsPreloaded(page, TEST_PATH, true);
    await expectFirstScreenFontsPreloaded(page, resultPath(RESULT_ID), true);
  });

  test("열 때는 페이지 글자만 담은 첫 화면 글꼴만 받고, 사이트 전체 글꼴은 load 뒤에", async ({ page }) => {
    await expectOnlyFirstScreenFontsBeforeLoad(page, TEST_PATH);
    await expectOnlyFirstScreenFontsBeforeLoad(page, resultPath(RESULT_ID));
  });

  test("글꼴이 늦게 와도 시작 제목과 소개, 단추가 움직이지 않음", async ({ page }) => {
    await expectNoShiftWhenFontsArrive(page, TEST_PATH, "[data-view='start'] h1.title", ["[data-view='start'] p.line", "[data-view='start'] [data-go='about']"]);
  });

  test("글꼴이 늦게 와도 결과 이름과 장면이 움직이지 않음", async ({ page }) => {
    await expectNoShiftWhenFontsArrive(page, resultPath(RESULT_ID), "figcaption b", ["figcaption span"]);
  });
});

test("첫 화면은 테스트 시작으로", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(`${SOCIAL_URL}${TEST_PATH}`);
});

test("앱 버튼은 테스트 id를 캠페인 값으로, 페이지 언어를 lang으로 붙인 /get(D150, #1752)", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${SOCIAL_URL}${TEST_PATH}result/knitting/`);
  // 앱 버튼은 생년월일을 넣은 상태의 사주 칸 안에 있어 기본 화면에서는 숨겨져 있습니다.
  const button = page.locator("a.btn.primary", { hasText: UI.appButton });
  await expect(button).toHaveCount(1);
  await expect(button).toHaveAttribute("href", appLink(TEST_ID, SOCIAL_LANG));
  await expect(button).toHaveAttribute("href", "https://myungli-diary.app/get?c=new-year-hobby&lang=ko");
  await context.close();
});
