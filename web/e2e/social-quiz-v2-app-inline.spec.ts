// social 두 테스트 v2의 화면 안 앱 버튼과 막대 숨김(AQ6 F25~F28, design 셀프 테스트 v2 앱 유도 버튼 명세 "화면 안 앱 버튼" 확인 ①~④).
// 상태 다섯(기본, 친구가 보냄, 생년월일 있음, 생년월일 없음, 신년 목표 일치와 신년 취미 친구와 나) x 두 폭(360x740, 412x915).
import { expect, test, type Page } from "@playwright/test";
import { judge } from "@myungli/quiz";
import { computeChart, type Chart } from "@myungli/saju";
import { testRoutes } from "../social/src/config/routes.ts";
import { MODEL_V2 as HOBBY_MODEL } from "../social/src/tests/new-year-hobby/model.ts";
import { TEST_ID_V2 as HOBBY_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { MODEL_V2 as RESOLUTION_MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { TEST_ID_V2 as RESOLUTION_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { finishV2, type BirthInput } from "./app-bar.ts";
import { V2_VIEWPORTS } from "./quiz-v2.ts";
import { stubQuizApi } from "./quiz-stats.ts";

test.setTimeout(90_000);

test.beforeEach(async ({ context, page }) => {
  await stubQuizApi(context, null);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const BIRTH: BirthInput = { date: "1998.05.04", time: "20:06" };

function chartOf(birth: BirthInput): Chart {
  const [year, month, day] = birth.date.split(".").map(Number) as [number, number, number];
  const [hour, minute] = (birth.time ?? "12:00").split(":").map(Number) as [number, number];
  const chart = computeChart({ calendar: "solar", year, month, day, isLeapMonth: false, time: { hour, minute } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

/** 신년 목표: 이 생년월일에서 응답 1위와 사주 대상이 같은(일치) 답. 점수표가 바뀌어도 찾도록 답 모양을 밀어 가며 고릅니다. */
const RESOLUTION_MATCH = (() => {
  const chart = chartOf(BIRTH);
  for (let shift = 0; shift < 200; shift++) {
    const answers = RESOLUTION_MODEL.questions.map((choices, index) => (index * (1 + (shift % 5)) + Math.floor(shift / 5)) % choices.length);
    if (judgeResolution(answers, chart, RESOLUTION_MODEL).goalCase === "match") return answers;
  }
  throw new Error("일치하는 답을 찾지 못함");
})();
const RESOLUTION_ANSWERS = RESOLUTION_MODEL.questions.map((choices, index) => index % choices.length);
const HOBBY_ANSWERS = HOBBY_MODEL.questions.map((question, index) => index % question.choices.length);

interface Suite {
  readonly name: string;
  readonly testId: string;
  /** 바로 위 요소와의 거리 하한(신년 목표 20, 신년 취미 한 줄 칸 34). */
  readonly gap: number;
  /** 명세 모양: 바탕색(CSS 값)과 높이 하한(신년 목표 최소 54, 신년 취미 52). */
  readonly look: { readonly background: string; readonly minHeight: number };
  readonly basicResult: string;
  readonly answers: readonly number[];
  /** 다섯째 상태(신년 목표 일치, 신년 취미 친구와 나)를 여는 길. */
  readonly fifth: { readonly name: string; readonly open: (page: Page) => Promise<void> };
  /** 생년월일 입력 칸(막대를 숨기는 다른 요소). */
  readonly birthField: string;
  /** 막대를 숨기지 않는 다른 주 버튼. */
  readonly otherButtons: string;
}

const SUITES: readonly Suite[] = [
  {
    name: "신년 목표",
    testId: RESOLUTION_V2,
    gap: 20,
    look: { background: "#2b2523", minHeight: 54 },
    basicResult: judgeResolution(RESOLUTION_ANSWERS, null, RESOLUTION_MODEL).resultId,
    answers: RESOLUTION_ANSWERS,
    fifth: { name: "일치", open: (page) => finishV2(page, testRoutes(RESOLUTION_V2).testPath, RESOLUTION_MATCH, BIRTH) },
    birthField: ".lock [data-birth]",
    otherButtons: "[data-share], .me-too a.press",
  },
  {
    name: "신년 취미",
    testId: HOBBY_V2,
    gap: 34,
    look: { background: "var(--color-neutral-900)", minHeight: 52 },
    basicResult: judge(HOBBY_MODEL, HOBBY_ANSWERS, null).resultId,
    answers: HOBBY_ANSWERS,
    fifth: {
      name: "친구와 나",
      open: async (page) => {
        const friend = judge(HOBBY_MODEL, HOBBY_ANSWERS.map((answer) => (answer + 1) % 2), null).resultId;
        await finishV2(page, `${testRoutes(HOBBY_V2).testPath}?with=${friend}`, HOBBY_ANSWERS, BIRTH);
        await expect(page.locator("[data-when='friend']")).toBeVisible();
      },
    },
    birthField: '[data-when="nobirth"] [data-birth]',
    otherButtons: "[data-share], [data-visitor-start]",
  },
];

const AVOID = (suite: Suite): string => `[data-app-inline], ${suite.birthField}`;
const settle = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))));

/** 화면(창) 안에 보이는 그 선택자 요소가 있는지. */
function onScreen(page: Page, selector: string): Promise<boolean> {
  return page.evaluate(
    (wanted) =>
      [...document.querySelectorAll(wanted)].some((element) => {
        if (element.getClientRects().length === 0) return false;
        const rect = element.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0;
      }),
    selector,
  );
}

const barAway = (page: Page): Promise<boolean> => page.locator("a[data-app-bar]").evaluate((bar) => bar.classList.contains("away") && (bar as HTMLElement).inert);

async function expectAppInline(page: Page, suite: Suite, inSaju: boolean): Promise<void> {
  // ① 보이는 화면 안 앱 버튼이 정확히 하나, 사주 칸 안 버튼이 있는 상태에는 칸 밖 버튼이 DOM에 없음
  const visible = page.locator("[data-app-inline]:visible");
  await expect(visible).toHaveCount(1);
  await expect(page.locator("[data-app-inline][data-from-template]")).toHaveCount(inSaju ? 0 : 1);
  await expect(visible).toHaveAttribute("href", /\/get\?c=/u);
  // ② 바로 위 요소(숨은 요소와 template은 건너뜀)와의 거리. 기울기와 등장 움직임을 빼려고 배치 상자(offset)로 잽니다.
  const gap = await visible.evaluate((button) => {
    let previous = button.previousElementSibling;
    while (previous !== null && (previous instanceof HTMLTemplateElement || previous.getClientRects().length === 0)) previous = previous.previousElementSibling;
    if (!(previous instanceof HTMLElement) || !(button instanceof HTMLElement)) throw new Error("바로 위 요소가 없음");
    if (previous.offsetParent !== button.offsetParent) throw new Error("배치 기준이 다름");
    return button.offsetTop - (previous.offsetTop + previous.offsetHeight);
  });
  expect(gap).toBeGreaterThanOrEqual(suite.gap - 1);
  // 모양(#1747): 칸 밖 버튼은 결과지와 다른 컴포넌트가 그려 scoped 규칙이 빠질 수 있으니 계산된 값을 봅니다.
  const look = await visible.evaluate((button, expected) => {
    // 명세 바탕색을 같은 방식으로 계산하려고 잠깐 붙였다 뗍니다(변수 값 hex를 rgb로 바꿈).
    const probe = document.createElement("div");
    probe.style.background = expected;
    button.parentElement?.append(probe);
    const expectedColor = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const style = getComputedStyle(button);
    return { background: style.backgroundColor, color: style.color, expectedColor, height: button.getBoundingClientRect().height };
  }, suite.look.background);
  expect(look.background).toBe(look.expectedColor);
  expect(contrastRatio(look.background, look.color)).toBeGreaterThanOrEqual(4.5);
  expect(look.height).toBeGreaterThanOrEqual(suite.look.minHeight - 1);
}

/** `rgb(r, g, b)` 두 색의 WCAG 대비. */
function contrastRatio(first: string, second: string): number {
  const luminance = (color: string): number => {
    const channels = color.match(/\d+(\.\d+)?/gu)?.slice(0, 3).map(Number);
    if (channels?.length !== 3) throw new Error(`색을 읽지 못함: ${color}`);
    const [red, green, blue] = channels.map((value) => {
      const unit = value / 255;
      return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

async function expectBarRules(page: Page, suite: Suite): Promise<void> {
  const bar = page.locator("a[data-app-bar]");
  // ③ 스크롤 0에서 막대가 보임
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar).not.toHaveClass(/\baway\b/u);
  // 다른 주 버튼만 화면에 있을 때는 막대가 보임(그렇게 놓을 수 있는 자리에서만)
  for (const index of Array.from({ length: await page.locator(`${suite.otherButtons} >> visible=true`).count() }, (_, i) => i)) {
    const other = page.locator(`${suite.otherButtons} >> visible=true`).nth(index);
    for (const block of ["start", "end", "center"] as const) {
      await other.evaluate((element, where) => element.scrollIntoView({ block: where }), block);
      await settle(page);
      if (await onScreen(page, AVOID(suite))) continue;
      expect(await onScreen(page, suite.otherButtons)).toBe(true);
      await expect(bar).not.toHaveClass(/\baway\b/u);
      break;
    }
  }
  // 앱 버튼을 화면 가운데로 옮기면 숨고(inert), 위로 올리면 다시 보임
  await page.locator("[data-app-inline]:visible").evaluate((element) => element.scrollIntoView({ block: "center" }));
  await expect(bar).toHaveClass(/\baway\b/u);
  expect(await barAway(page)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar).not.toHaveClass(/\baway\b/u);
  // 생년월일 없음: 입력 칸을 화면에 넣어도 숨음
  const field = page.locator(`${suite.birthField} >> visible=true`).first();
  if ((await field.count()) > 0) {
    await field.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expect(bar).toHaveClass(/\baway\b/u);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(bar).not.toHaveClass(/\baway\b/u);
  }
  // ④ 막대가 숨는 스크롤 자리마다 화면 안에 앱 버튼이나 생년월일 입력 칸이 보임
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const missing: number[] = [];
  for (let y = 0; y <= max + 120; y += 120) {
    await page.evaluate((top) => window.scrollTo(0, top), Math.min(y, max));
    await settle(page);
    if ((await barAway(page)) && !(await onScreen(page, AVOID(suite)))) missing.push(Math.min(y, max));
  }
  expect(missing, "막대가 숨었는데 누를 앱 버튼이 없는 스크롤 자리").toEqual([]);
}

for (const viewport of V2_VIEWPORTS) {
  for (const suite of SUITES) {
    test.describe(`${suite.name} 화면 안 앱 버튼 ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });
      const routes = testRoutes(suite.testId);

      test("기본: 나도 해 보기 칸 아래 하나", async ({ page }) => {
        await page.goto(routes.resultPath(suite.basicResult));
        await expectAppInline(page, suite, false);
        await expectBarRules(page, suite);
      });

      test("친구가 보냄: 나도 해 보기 칸 아래 하나", async ({ page }) => {
        await page.goto(routes.sharedResultPath(suite.basicResult));
        await expect(page.locator("[data-when='shared']")).toBeVisible();
        await expectAppInline(page, suite, false);
        await expectBarRules(page, suite);
      });

      test("생년월일 있음: 사주 칸 안 하나", async ({ page }) => {
        await finishV2(page, routes.testPath, suite.answers, BIRTH);
        await expect(page.locator("[data-when='birth']").first()).toBeVisible();
        await expectAppInline(page, suite, true);
        await expectBarRules(page, suite);
      });

      test("생년월일 없음: 잠긴 칸 아래 하나, 생년월일을 넣어 다시 보면 사주 칸 안 하나", async ({ page }) => {
        await finishV2(page, routes.testPath, suite.answers, null);
        await expect(page.locator("[data-when='nobirth']").first()).toBeVisible();
        await expectAppInline(page, suite, false);
        await expectBarRules(page, suite);
        // 생년월일을 넣어 다시 보면 칸 밖 버튼은 떨어지고 사주 칸 안 버튼 하나만 남음(같은 결과면 그 자리, 바뀌면 새 주소)
        await page.locator("#again-date").fill(BIRTH.date);
        await page.locator("[data-rejudge]").click();
        await expect(page.locator("[data-when='birth']").first()).toBeVisible();
        await expectAppInline(page, suite, true);
      });

      test(`${suite.fifth.name}: 사주 칸 안 하나`, async ({ page }) => {
        await suite.fifth.open(page);
        await expectAppInline(page, suite, true);
        await expectBarRules(page, suite);
      });
    });
  }
}
