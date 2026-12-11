// social 두 테스트 v2의 AQ6 표시 고침(Ledger #1726, Frago #1728, design V153)을 봅니다.
// E5 줄바꿈 구 묶음(design web/quiz/v2.md 6절): 화면 글의 덩어리(U+00A0로 이은 어절)가 두 폭 모두 한 줄 안이고 가로로 넘치지 않음.
// 신년 목표 6번 대사 선택지 말풍선과 이유 문장 대상 알약, 신년 취미 척도 스티커 이모지 한 줄(design 두 테스트 README "AQ6 고침").
import { expect, test, type Page } from "@playwright/test";
import { computeChart, type Chart } from "@myungli/saju";
import { testRoutes } from "../social/src/config/routes.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { TEST_ID_V2 as HOBBY_V2 } from "../social/src/tests/new-year-hobby/variants.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { MODEL_V2 as HOBBY_MODEL } from "../social/src/tests/new-year-hobby/model.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";
import { MODEL_V2 as RESOLUTION_MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { TEST_ID as RESOLUTION_V1 } from "../social/src/tests/new-year-resolution/client-data.ts";
import { speechQuestions, TEST_ID_V2 as RESOLUTION_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { bindPhrases, NO_BREAK_SPACE, phraseGroups } from "../social/src/text/phrase.ts";
import { answerAll, finishV2, type BirthInput } from "./app-bar.ts";
import { V2_VIEWPORTS } from "./quiz-v2.ts";
import { stubQuizApi } from "./quiz-stats.ts";

test.setTimeout(60_000);

test.beforeEach(async ({ context, page }) => {
  await stubQuizApi(context, null);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const RESOLUTION = loadNewYearResolution(RESOLUTION_V2);
const HOBBY = loadNewYearHobby(HOBBY_V2);
const HOBBY_MODEL_ANSWERS = HOBBY_MODEL.questions.map((question, index) => index % question.choices.length);
const resolutionResult = (id: string) => {
  const result = RESOLUTION.results.find((entry) => entry.id === id);
  if (result === undefined) throw new Error(`결과 없음: ${id}`);
  return result;
};

interface PhraseBreak {
  readonly phrase: string;
  readonly tops: readonly number[];
}

/**
 * 보이는 글에서 U+00A0으로 이은 덩어리가 두 줄 이상에 걸친 것(줄 상자 위 끝이 1px 넘게 다름).
 * 덩어리 하나가 줄 폭보다 길면 그 안에서 꺾이는 것이 규칙이라(v2.md 6절), 그런 덩어리는 따로 넘침 검사로 봅니다.
 */
function brokenPhrases(page: Page): Promise<PhraseBreak[]> {
  return page.evaluate((nbsp) => {
    const found: PhraseBreak[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      const parent = node.parentElement;
      if (!text.includes(nbsp) || parent === null || parent.closest("[hidden], script, style, template") !== null) continue;
      if (parent.getClientRects().length === 0) continue;
      for (const match of text.matchAll(new RegExp(`[^\\s${nbsp}]+(?:${nbsp}[^\\s${nbsp}]+)+`, "gu"))) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
        const tops = [...new Set(rects.map((rect) => Math.round(rect.top)))];
        const width = parent.getBoundingClientRect().width;
        const phraseWidth = range.getBoundingClientRect().width;
        if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 1 && phraseWidth <= width) found.push({ phrase: match[0], tops });
      }
    }
    return found;
  }, NO_BREAK_SPACE);
}

/** 화면 글 자리(`data-slot`)와 본문의 가로 넘침. */
function horizontalOverflows(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const over = (element: Element): boolean => element.scrollWidth > element.clientWidth + 1;
    const slots = [...document.querySelectorAll("[data-slot]")].filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).overflow === "visible" && over(element));
    return [...(over(document.documentElement) ? ["문서"] : []), ...slots.map((element) => element.getAttribute("data-slot") ?? "")];
  });
}

/** 그 문장이 화면에 구 묶음대로 들어 있음(덩어리 안 U+00A0, 사이 띄어쓰기). */
async function expectBoundText(page: Page, text: string): Promise<void> {
  const bound = bindPhrases(text);
  expect(bound).not.toBe(text);
  const found = await page.evaluate((wanted) => [...document.querySelectorAll("body *")].some((element) => element.getClientRects().length > 0 && element.textContent?.trim() === wanted), bound);
  expect(found, `${text}가 구 묶음으로 보이지 않음`).toBe(true);
}

for (const viewport of V2_VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("E5 신년 목표 생년월일 장: 사용자 지적 문장이 덩어리 사이에서만 꺾임", async ({ page }) => {
      expect(phraseGroups(RESOLUTION.ui.aboutTitle)).toContain("나에 대해");
      await page.goto(testRoutes(RESOLUTION_V2).testPath);
      await page.locator("[data-view='start'] [data-go='q']").click();
      await answerAll(
        page,
        RESOLUTION_MODEL.questions.map(() => 0),
      );
      await expect(page.locator("[data-view='about']")).toBeVisible();
      await expectBoundText(page, RESOLUTION.ui.aboutTitle);
      expect(await brokenPhrases(page)).toEqual([]);
      expect(await horizontalOverflows(page)).toEqual([]);
    });

    for (const { id, field, phrase } of [
      { id: "money-routine", field: "name", phrase: "100만 원" },
      { id: "study-easy", field: "first", phrase: "한 권" },
    ] as const) {
      test(`E5 신년 목표 ${id} 결과: "${phrase}"가 한 줄 안`, async ({ page }) => {
        const text = resolutionResult(id)[field];
        expect(phraseGroups(text)).toContain(phrase);
        await page.goto(testRoutes(RESOLUTION_V2).resultPath(id));
        await expect(page.locator(`[data-result-id='${id}']`)).toBeAttached();
        await expectBoundText(page, text);
        expect(await brokenPhrases(page)).toEqual([]);
        expect(await horizontalOverflows(page)).toEqual([]);
      });
    }

    test("E5 신년 취미 시작과 결과: 덩어리가 줄에서 갈리지 않음", async ({ page }) => {
      await page.goto(testRoutes(HOBBY_V2).testPath);
      expect(await brokenPhrases(page)).toEqual([]);
      for (const result of HOBBY.results.slice(0, 6)) {
        await page.goto(testRoutes(HOBBY_V2).resultPath(result.id));
        await expect(page.locator("main")).toBeVisible();
        expect(await brokenPhrases(page), result.id).toEqual([]);
        expect(await horizontalOverflows(page), result.id).toEqual([]);
      }
    });
  });
}

test("E5 공유 글과 머리 meta에는 U+00A0이 없음", async ({ page }) => {
  const id = "money-routine";
  await page.goto(testRoutes(RESOLUTION_V2).resultPath(id));
  const head = await page.evaluate(() => [document.title, ...[...document.querySelectorAll("meta[content]")].map((meta) => meta.getAttribute("content") ?? "")].join("\n"));
  expect(head).toContain(resolutionResult(id).name);
  expect(head.includes(NO_BREAK_SPACE)).toBe(false);
});

/** 신년 목표: 이 생년월일과 아래에서 찾은 답이면 결과에 사주 이유 문장이 나옵니다(카드 한 장이 사주 대상). */
const RESOLUTION_BIRTH: BirthInput = { date: "1998.05.04", time: "20:06" };

function chartOf(birth: BirthInput): Chart {
  const [year, month, day] = birth.date.split(".").map(Number) as [number, number, number];
  const [hour, minute] = (birth.time ?? "12:00").split(":").map(Number) as [number, number];
  const chart = computeChart({ calendar: "solar", year, month, day, isLeapMonth: false, time: { hour, minute } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

/** 이유 문장이 "응답과 사주가 갈림"(answer, luck)인 답. 점수표가 바뀌어도 찾도록 답 모양을 밀어 가며 고릅니다. */
const LUCK_ANSWERS = (() => {
  const chart = chartOf(RESOLUTION_BIRTH);
  for (let shift = 0; shift < 60; shift++) {
    const answers = RESOLUTION_MODEL.questions.map((choices, index) => (index * (1 + (shift % 3)) + shift) % choices.length);
    if (["answer", "luck"].includes(judgeResolution(answers, chart, RESOLUTION_MODEL).goalCase)) return answers;
  }
  throw new Error("사주가 갈리는 답을 찾지 못함");
})();

const SPEECH_QUESTION = speechQuestions(RESOLUTION_V2)[0] ?? -1;
const QUOTES = /["“”]/u;

/** 신년 목표 v2 문항 화면을 그 문항까지 엽니다(앞 문항은 첫 선택지). */
async function openQuestion(page: Page, testId: string, index: number): Promise<void> {
  await page.goto(testRoutes(testId).testPath);
  await page.locator("[data-view='start'] [data-go='q']").click();
  await answerAll(page, Array.from({ length: index }, () => 0));
  await expect(page.locator(`[data-question="${index}"]`)).toBeVisible();
}

for (const viewport of V2_VIEWPORTS) {
  test.describe(`AQ6 표시 ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("신년 목표 6번: 선택지마다 말풍선 하나, 글과 겹치지 않고 둘째 줄도 같은 시작", async ({ page }) => {
      expect(SPEECH_QUESTION).toBe(5);
      await openQuestion(page, RESOLUTION_V2, SPEECH_QUESTION);
      const options = page.locator(`[data-question="${SPEECH_QUESTION}"] [data-option]`);
      const count = await options.count();
      expect(count).toBe(RESOLUTION.questions[SPEECH_QUESTION]?.options.length);
      for (let index = 0; index < count; index++) await expect(options.nth(index).locator("[data-speech-icon]")).toHaveCount(1);
      expect(await page.locator(`[data-question]:not([data-question="${SPEECH_QUESTION}"]) [data-speech-icon]`).count()).toBe(0);
      await expect(page.locator(`[data-question="${SPEECH_QUESTION}"] [data-slot='question.speech']`)).toHaveCount(count);

      // 가장 긴 선택지 글을 두 줄이 되게 늘려 매달린 들여쓰기를 봅니다.
      const measured = await options.evaluateAll((buttons) =>
        buttons.map((button, index) => {
          const text = button.querySelector("[data-slot='question.speech']");
          const icon = button.querySelector("[data-speech-icon]");
          if (text === null || icon === null) throw new Error("말풍선이나 글 칸이 없음");
          if (index === 0) text.textContent = `${text.textContent ?? ""} 오늘은 나랑 같이 동네 한 바퀴만 천천히 걸어 보자`;
          const range = document.createRange();
          range.selectNodeContents(text);
          const lines = [...range.getClientRects()].filter((rect) => rect.width > 0);
          const lefts = [...new Map(lines.map((rect) => [Math.round(rect.top), rect.left])).values()];
          const iconBox = icon.getBoundingClientRect();
          return { lines: lefts.length, leftGap: Math.max(...lefts) - Math.min(...lefts), iconRight: iconBox.right, textLeft: Math.min(...lefts) };
        }),
      );
      for (const option of measured) expect(option.iconRight).toBeLessThanOrEqual(option.textLeft + 0.5);
      expect(measured[0]?.lines).toBeGreaterThanOrEqual(2);
      expect(measured[0]?.leftGap).toBeLessThanOrEqual(1);
    });

    test("신년 목표 이유 문장: 알약 수가 대상 자리 수와 같고, 알약과 바로 뒤 조사가 한 줄, 긴 문장도 넘치지 않음", async ({ page }) => {
      await finishV2(page, testRoutes(RESOLUTION_V2).testPath, LUCK_ANSWERS, RESOLUTION_BIRTH);
      const why = page.locator("[data-slot='luck.why']");
      await expect(why).toBeVisible();
      const goalCase = judgeResolution(LUCK_ANSWERS, chartOf(RESOLUTION_BIRTH), RESOLUTION_MODEL).goalCase;
      const template = goalCase === "answer" ? RESOLUTION.why.answer : RESOLUTION.why.luck;
      await expect(why.locator("[data-why-target]")).toHaveCount([...template.matchAll(/\{\w+/gu)].length);
      // 같은 줄: 알약과 조사 글 상자의 세로 가운데 차가 줄 높이 절반 미만(알약 상자와 글 상자는 위 끝이 1~2px 다를 수 있음)
      const sameLine = (): Promise<boolean[]> =>
        why.locator("[data-why-goal]").evaluateAll((goals) =>
          goals.map((goal) => {
            const range = document.createRange();
            range.selectNodeContents(goal);
            const centers = [...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => rect.top + rect.height / 2);
            return Math.max(...centers) - Math.min(...centers) < parseFloat(getComputedStyle(goal).lineHeight) / 2;
          }),
        );
      expect(await sameLine()).not.toContain(false);
      // 2절 상한 초과: 틀 글을 상한의 두 배쯤으로 늘려도 문장 칸과 문서가 가로로 넘치지 않고 묶음은 한 줄
      await why.evaluate((element) => {
        for (const node of element.childNodes) if (node.nodeType === Node.TEXT_NODE) node.textContent = `${node.textContent ?? ""} 가나다라 마바사 아자차카 타파하 `;
      });
      expect(await sameLine()).not.toContain(false);
      expect(await why.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      expect(await horizontalOverflows(page)).toEqual([]);
    });

    test("신년 취미 척도 스티커: 네 구간과 상한 초과 문구 모두 이모지와 한 줄, 줄 밖으로 넘치지 않음", async ({ page }) => {
      const friend = HOBBY.results[0]?.id ?? "";
      await finishV2(page, `${testRoutes(HOBBY_V2).testPath}?with=${friend}`, HOBBY_MODEL_ANSWERS, null);
      await expect(page.locator("[data-when='friend']")).toBeVisible();
      const ui = HOBBY.ui as Readonly<Record<string, string | undefined>>;
      const bands = ["pairScaleTop", "pairScaleHigh", "pairScaleMid", "pairScaleLow"].map((key) => ({ text: ui[key] ?? "", emoji: ui[`${key}Emoji`] ?? "" }));
      expect(bands.every((band) => band.text !== "" && band.emoji !== "")).toBe(true);
      for (const band of [...bands, { text: "가".repeat(30), emoji: "💞" }]) {
        const box = await page.locator("[data-match]").evaluate((match, { text, emoji }) => {
          const scaleText = match.querySelector<HTMLElement>("[data-scale-text]");
          const scaleEmoji = match.querySelector<HTMLElement>("[data-scale-emoji]");
          const row = match.querySelector<HTMLElement>(".row");
          const scale = match.querySelector<HTMLElement>(".scale");
          if (!scaleText || !scaleEmoji || !row || !scale) throw new Error("스티커 칸이 없음");
          scaleText.textContent = text;
          scaleEmoji.textContent = emoji;
          // 스티커의 -3도 기울기를 풀고 잽니다(기울면 가로로 떨어진 두 칸의 세로 가운데가 거리 x sin 3도만큼 어긋남).
          scale.style.transform = "none";
          const [t, e, s, area] = [scaleText, scaleEmoji, scale, row.parentElement ?? row].map((element) => element.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect, DOMRect];
          return { centerGap: Math.abs(t.top + t.height / 2 - (e.top + e.height / 2)), emojiAfter: e.left - t.right, overLeft: area.left - s.left, overRight: s.right - area.right };
        }, band);
        expect(box.centerGap, band.text).toBeLessThanOrEqual(2);
        expect(box.emojiAfter, band.text).toBeGreaterThanOrEqual(-0.5);
        expect(box.overLeft, band.text).toBeLessThanOrEqual(2);
        expect(box.overRight, band.text).toBeLessThanOrEqual(2);
      }
    });
  });
}

test("신년 목표 6번 선택지 글에 따옴표가 없음(writing 원고에서 뺌)", async ({ page }) => {
  const options = RESOLUTION.questions[SPEECH_QUESTION]?.options ?? [];
  test.skip(options.some((option) => QUOTES.test(option)), "writing #1731(따옴표 빼기) 병합 전 원고");
  await openQuestion(page, RESOLUTION_V2, SPEECH_QUESTION);
  const texts = await page.locator(`[data-question="${SPEECH_QUESTION}"] [data-option]`).allInnerTexts();
  expect(texts.filter((text) => QUOTES.test(text))).toEqual([]);
});

test("v1은 말풍선 없음(E13)", async ({ page }) => {
  await page.goto(testRoutes(RESOLUTION_V1).testPath);
  await expect(page.locator("[data-question]")).not.toHaveCount(0);
  expect(await page.locator("[data-speech-icon]").count()).toBe(0);
});
