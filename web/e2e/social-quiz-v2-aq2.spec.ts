// social 두 테스트 v2의 AQ2 변경(Ledger #1608, Frago #1611, design V148, V149)을 봅니다.
// E2 생년월일 장은 마지막 문항 뒤, 두 버튼 같은 무게 / E6 신년 목표 결과지 / E7 소품 겹침 / E9 공유 데이터 / E10 첫 주소 og / E11 글 자리 / E13 v1 그대로.
import { expect, test, type Page } from "@playwright/test";
import { computeChart, weakestElement, type Chart } from "@myungli/saju";
import { judge } from "@myungli/quiz";
import { testRoutes } from "../social/src/config/routes.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { MODEL_V2 as HOBBY_MODEL } from "../social/src/tests/new-year-hobby/model.ts";
import { TEST_ID_V2 as HOBBY_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { MODEL_V2 as RESOLUTION_MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { TEST_ID_V2 as RESOLUTION_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { answerAll, finishV2, type BirthInput } from "./app-bar.ts";
import { SOCIAL_URL } from "./playwright.config.ts";
import { V2_VIEWPORTS, checkSlots, expectNoPropOverlap, slotRules } from "./quiz-v2.ts";
import { shownStats, stubQuizApi } from "./quiz-stats.ts";

// 글 자리 폭(E11)은 소수 px까지 견줍니다. Linux headless Chromium은 글꼴 hinting 때문에 글자 폭을 CSS 1px로 반올림해
// (Gowun Dodum 16px 17자: macOS 247.5px, Linux 255px) design 상한 글이 CI에서만 넘칩니다. hinting을 꺼 소수 폭으로 잽니다.
// 이 파일만 바꿔 다른 e2e(대체 글꼴 보정 #1576 등)의 렌더링은 그대로 둡니다.
test.use({ launchOptions: { args: ["--font-render-hinting=none"] } });

test.setTimeout(90_000);

/**
 * 내 결과 칸(`data-when`)이 스크립트로 다 바뀐 뒤에 잽니다. 정적 HTML은 방문자 칸을 보이다가 내 결과면 숨겨,
 * 느린 네트워크(staging)에서는 글을 넣고 재는 사이에 칸이 사라질 수 있습니다. 모든 칸이 한 번에 바뀌어 저장 버튼 하나로 봅니다.
 */
async function mineApplied(page: Page): Promise<void> {
  await expect(page.locator("[data-save-image]")).toBeVisible();
}

const BIRTH: BirthInput = { date: "1998.05.04", time: "20:06" };

function chartOf(input: { year: number; month: number; day: number }): Chart {
  const chart = computeChart({ calendar: "solar", ...input, isLeapMonth: false, time: { hour: 20, minute: 6 } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}
const BIRTH_CHART = chartOf({ year: 1998, month: 5, day: 4 });

const resolution = {
  id: RESOLUTION_V2,
  routes: testRoutes(RESOLUTION_V2),
  content: loadNewYearResolution(RESOLUTION_V2),
  answers: RESOLUTION_MODEL.questions.map((choices, index) => index % choices.length),
};
const hobby = {
  id: HOBBY_V2,
  routes: testRoutes(HOBBY_V2),
  content: loadNewYearHobby(HOBBY_V2),
  answers: HOBBY_MODEL.questions.map((question, index) => index % question.choices.length),
};
const RESOLUTION_IDS = resolution.content.results.map((result) => result.id);
const HOBBY_IDS = hobby.content.results.map((result) => result.id);

/** 신년 목표 답 중 이 생년월일에서 응답과 사주가 같은(일치) 답과, 둘이 갈리는(카드 두 장) 답. */
function resolutionAnswers(goalCase: "match" | "pair"): number[] {
  const sizes = RESOLUTION_MODEL.questions.map((choices) => choices.length);
  // 시드 고정 난수(mulberry32)로 답을 고릅니다. 실행마다 같은 답이 나옵니다.
  let state = 2027;
  const random = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  for (let tries = 0; tries < 200_000; tries++) {
    const answers = sizes.map((size) => Math.floor(random() * size));
    const judgement = judgeResolution(answers, BIRTH_CHART, RESOLUTION_MODEL);
    if (goalCase === "match" ? judgement.goalCase === "match" : judgement.goalCase !== "match") return answers;
  }
  throw new Error(`${goalCase} 답을 찾지 못함`);
}

test.beforeEach(async ({ context }) => {
  await stubQuizApi(context, null);
});

test.describe("생년월일 장은 마지막 문항 뒤(E2)", () => {
  for (const quiz of [resolution, hobby]) {
    test(`${quiz.id}: 시작은 첫 문항으로, 생년월일 칸은 진행 칸 맨 뒤, 마지막 답 뒤 생년월일 장, 이전 버튼 없음`, async ({ page }) => {
      await page.goto(quiz.routes.testPath);
      await page.locator("[data-view='start'] [data-go='q']").click();
      await expect(page.locator('[data-question="0"]')).toBeVisible();
      // 생년월일 칸은 진행 칸 맨 뒤 하나(AQ5 design v2.md 4절)
      const birthDot = page.locator("[data-view='q'] [data-q-about]");
      await expect(birthDot).toHaveCount(1);
      expect(await birthDot.evaluate((element) => element.nextElementSibling === null && element.previousElementSibling?.hasAttribute("data-q-jump"))).toBe(true);
      await answerAll(page, quiz.answers);
      const about = page.locator("[data-view='about']");
      await expect(about).toBeVisible();
      await expect(page.locator("[data-view='q']")).toBeHidden();
      // 두 버튼은 같은 모양(같은 무게)
      const look = (selector: string) =>
        page.locator(selector).evaluate((element) => {
          const style = getComputedStyle(element);
          return { background: style.backgroundColor, color: style.color, shadow: style.boxShadow, font: style.font, height: element.getBoundingClientRect().height };
        });
      expect(await look("[data-about-next]")).toEqual(await look("[data-about-skip]"));
      // v2 생년월일 장에는 "이전" 버튼이 없음(AQ5-DS2, AQ5-R1). 마지막 문항으로 가는 길은 진행 칸입니다.
      await expect(about.locator("[data-go]")).toHaveCount(0);
    });
  }
});

test.describe("신년 목표 v2 결과지(E6)", () => {
  test("카드 두 장: 차례, 동사형 대상 이름과 구체 목표, 2위 카드는 그 결과 페이지 링크, 뺀 칸 없음, 친구 초대 버튼", async ({ page }) => {
    const answers = resolutionAnswers("pair");
    const judgement = judgeResolution(answers, BIRTH_CHART, RESOLUTION_MODEL);
    await finishV2(page, resolution.routes.testPath, answers, BIRTH);
    await expect(page).toHaveURL(`${SOCIAL_URL}${resolution.routes.sharedResultPath(judgement.resultId)}`);
    const { ui, targets, results } = resolution.content;
    const resultName = (target: string) => results.find((result) => result.id === `${target}-${judgement.way}`)?.name;
    const targetName = (target: string) => targets.find((entry) => entry.id === target)?.name;
    const side = judgement.side ?? "";

    await expect(page.locator(".result-name .scene-lead")).toHaveText(ui.sceneLead ?? "");
    await expect(page.locator('[data-goal="0"] [data-goal-name]')).toHaveText(targetName(judgement.main) ?? "");
    await expect(page.locator('[data-goal="0"] [data-goal-goal]')).toHaveText(resultName(judgement.main) ?? "");
    await expect(page.locator('[data-goal="1"] [data-goal-name]')).toHaveText(targetName(side) ?? "");
    await expect(page.locator('[data-goal="1"] [data-goal-goal]')).toHaveText(resultName(side) ?? "");
    await expect(page.locator("[data-goal-link]")).toHaveAttribute("href", resolution.routes.resultPath(`${side}-${judgement.way}`));
    await expect(page.locator('[data-goal="0"]').locator("xpath=ancestor::a")).toHaveCount(0);

    // 차례: 결과 → 추천 목표 → 실천 스타일 → 1월 첫 주 → 사주 → 친구 초대 → 다시 하기
    const order = await page.evaluate(() =>
      [".result-name", ".goals", "[data-style-title]", ".first-step", "[data-luck-title]", ".invite [data-share]", ".again"].map(
        (selector) => document.querySelector(selector)?.getBoundingClientRect().top ?? Number.NaN,
      ),
    );
    expect(order.every((top, index) => index === 0 || top > (order[index - 1] ?? Number.POSITIVE_INFINITY))).toBe(true);
    await expect(page.locator("[data-weave-line], [data-evidence], .mates")).toHaveCount(0);
    await expect(page.locator(".invite [data-share]")).toHaveText(ui.shareButton);

    // 막대마다 위에 이름 줄
    await expect(page.locator(".bar-v2 .bar-head .bar-name").first()).toBeVisible();

    await page.locator("[data-goal-link]").click();
    await expect(page).toHaveURL(`${SOCIAL_URL}${resolution.routes.resultPath(`${side}-${judgement.way}`)}`);
  });

  test("일치: 넓은 쪽지에 동사형 대상 이름, 이 결과 이름, 축하 줄", async ({ page }) => {
    const answers = resolutionAnswers("match");
    const judgement = judgeResolution(answers, BIRTH_CHART, RESOLUTION_MODEL);
    await finishV2(page, resolution.routes.testPath, answers, BIRTH);
    await expect(page).toHaveURL(`${SOCIAL_URL}${resolution.routes.sharedResultPath(judgement.resultId)}`);
    const { targets, results, match } = resolution.content;
    await expect(page.locator("[data-match-name]")).toHaveText(targets.find((entry) => entry.id === judgement.main)?.name ?? "");
    await expect(page.locator("[data-match-goal]")).toHaveText(results.find((result) => result.id === judgement.resultId)?.name ?? "");
    await expect(page.locator("[data-match-line]")).toHaveText(match[judgement.main] ?? "");
  });
});

/** navigator.share가 받은 데이터를 잡습니다. */
async function captureShare(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const captured: ShareData[] = [];
    (window as unknown as { __shared: ShareData[] }).__shared = captured;
    Object.defineProperty(navigator, "share", { configurable: true, value: (data: ShareData) => (captured.push(data), Promise.resolve()) });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  });
}
const sharedData = (page: Page) => page.evaluate(() => (window as unknown as { __shared: ShareData[] }).__shared);

test.describe("공유 데이터(E9)", () => {
  test("v2는 글 하나(문장 뒤 띄어쓰기와 주소), url 칸 없음", async ({ page }) => {
    await captureShare(page);
    await finishV2(page, resolution.routes.testPath, resolution.answers, null);
    await expect(page).toHaveURL(/\/result\//);
    await page.locator("[data-share]").click();
    await expect.poll(() => sharedData(page)).toHaveLength(1);
    const [data] = await sharedData(page);
    expect(Object.keys(data ?? {})).toEqual(["text"]);
    expect(data?.text).toMatch(new RegExp(` ${SOCIAL_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/test/${RESOLUTION_V2}/result/[a-z-]+/\\?from=share$`));
  });

  test("v1은 그대로 글과 주소를 따로", async ({ page }) => {
    await captureShare(page);
    const v1 = testRoutes("new-year-resolution");
    await page.goto(v1.testPath);
    await page.locator("[data-go='about']").click();
    await page.locator("[data-about-skip]").click();
    const model = (await import("../social/src/tests/new-year-resolution/model.ts")).MODEL;
    await answerAll(page, model.questions.map((choices, index) => index % choices.length));
    await expect(page).toHaveURL(/\/result\//);
    await page.locator("[data-share]").click();
    await expect.poll(() => sharedData(page)).toHaveLength(1);
    const [data] = await sharedData(page);
    expect(Object.keys(data ?? {}).sort()).toEqual(["text", "url"]);
    expect(data?.url).toMatch(/\/test\/new-year-resolution\/result\/[a-z-]+\/\?from=share$/);
  });
});

test.describe("첫 주소 og(E10)", () => {
  for (const quiz of [resolution, hobby]) {
    test(`${quiz.id}: og-start.jpg 절대 주소, 1200x630, alt는 제목`, async ({ page, request }) => {
      await page.goto(quiz.routes.testPath);
      const meta = (property: string) => page.locator(`meta[property="${property}"]`).getAttribute("content");
      const image = await meta("og:image");
      expect(image).toMatch(new RegExp(`^${SOCIAL_URL}/_astro/og-start\\.[\\w-]+\\.jpg$`));
      expect(await meta("og:image:width")).toBe("1200");
      expect(await meta("og:image:height")).toBe("630");
      expect(await meta("og:image:alt")).toBe(quiz.content.ui.title);
      const response = await request.get(image ?? "");
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/jpeg");
    });
  }
});

test.describe("v1은 그대로(E13)", () => {
  for (const id of ["new-year-resolution", "new-year-hobby"]) {
    test(`${id}: 글 자리, 소품 표시, 첫 주소 og 없음, 생년월일 장은 처음`, async ({ page }) => {
      const routes = testRoutes(id);
      await page.goto(routes.testPath);
      await expect(page.locator("[data-slot], [data-prop]")).toHaveCount(0);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
      await expect(page.locator("[data-view='start'] [data-go='about']")).toHaveCount(1);
      await page.goto(routes.resultPath(id === "new-year-resolution" ? "body-proof" : HOBBY_IDS[0] ?? ""));
      await expect(page.locator("[data-slot], [data-prop]")).toHaveCount(0);
    });
  }
});

// E7, E11: 상태와 폭마다 소품 겹침과 글 자리. 움직임 줄이기로 소품이 다 붙은 뒤 잽니다.
type Quiz = typeof resolution | typeof hobby;
interface ScreenState {
  readonly name: string;
  readonly open: (page: Page) => Promise<void>;
}

function screenStates(quiz: Quiz): ScreenState[] {
  const ids = quiz === resolution ? RESOLUTION_IDS : HOBBY_IDS;
  const anyId = ids[0] ?? "";
  const toAbout = async (page: Page) => {
    await page.goto(quiz.routes.testPath);
    await page.locator("[data-view='start'] [data-go='q']").click();
    await answerAll(page, quiz.answers);
    await expect(page.locator("[data-view='about']")).toBeVisible();
  };
  const states: ScreenState[] = [
    { name: "start", open: (page) => page.goto(quiz.routes.testPath).then(() => undefined) },
    {
      name: "question",
      open: async (page) => {
        await page.goto(quiz.routes.testPath);
        await page.locator("[data-view='start'] [data-go='q']").click();
        await expect(page.locator('[data-question="0"]')).toBeVisible();
      },
    },
    { name: "birth", open: toAbout },
    {
      name: "wait",
      open: async (page) => {
        await toAbout(page);
        // 대기 화면은 판정 동안만 잠깐 보여, 화면 바꾸기만 흉내 냅니다.
        await page.evaluate(() => {
          document.querySelectorAll<HTMLElement>("[data-view]").forEach((view) => (view.hidden = view.dataset.view !== "wait"));
        });
      },
    },
    { name: "result-basic", open: (page) => page.goto(quiz.routes.resultPath(anyId)).then(() => undefined) },
    { name: "result-shared", open: (page) => page.goto(quiz.routes.sharedResultPath(anyId)).then(() => undefined) },
    {
      name: "result-mine-birth",
      open: async (page) => {
        await finishV2(page, quiz.routes.testPath, quiz === resolution ? resolutionAnswers("pair") : quiz.answers, BIRTH);
        await expect(page).toHaveURL(/\/result\//);
        await mineApplied(page);
      },
    },
    {
      name: "result-mine-nobirth",
      open: async (page) => {
        await finishV2(page, quiz.routes.testPath, quiz.answers, null);
        await expect(page).toHaveURL(/\/result\//);
        await mineApplied(page);
      },
    },
  ];
  if (quiz === resolution) {
    states.push({
      name: "result-match",
      open: async (page) => {
        await finishV2(page, quiz.routes.testPath, resolutionAnswers("match"), BIRTH);
        await expect(page).toHaveURL(/\/result\//);
        await mineApplied(page);
      },
    });
  } else {
    const friend = judge(HOBBY_MODEL, quiz.answers.map((answer) => answer), weakestElement(BIRTH_CHART.elements)).resultId;
    states.push({
      name: "result-pair",
      open: async (page) => {
        await finishV2(page, `${quiz.routes.testPath}?with=${friend}`, quiz.answers, BIRTH);
        await expect(page.locator("[data-when='friend']")).toBeVisible();
      },
    });
  }
  return states;
}

for (const quiz of [resolution, hobby]) {
  const ids = quiz === resolution ? RESOLUTION_IDS : HOBBY_IDS;
  for (const [viewportIndex, viewport] of V2_VIEWPORTS.entries()) {
    test.describe(`${quiz.id} ${viewport.width}x${viewport.height} 소품과 글 자리(E7, E11)`, () => {
      test.use({ viewport, reducedMotion: "reduce" });
      test.beforeEach(async ({ context }) => {
        // 참여 숫자 칸(스티커, 누적 줄)도 보이게 표시 기준을 넘는 집계를 줍니다.
        await stubQuizApi(context, shownStats(ids, ids[0] ?? "", ids[1] ?? ""));
      });
      for (const state of screenStates(quiz)) {
        test(state.name, async ({ page }) => {
          await state.open(page);
          const where = `${quiz.id} ${viewport.width} ${state.name}`;
          await expectNoPropOverlap(page, where);
          await checkSlots(page, slotRules(quiz.id, viewportIndex === 0 ? 0 : 1), where);
        });
      }
    });
  }
}
