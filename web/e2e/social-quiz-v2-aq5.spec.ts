// social 두 테스트 v2의 AQ5 변경(Ledger #1703, Frago #1706, D158)을 봅니다.
// E3 진행 칸(F16, F17, F20 자리, design v2.md 4절). E4 F15 연필(신년 목표 README "AQ5 고침"). F22 친구와 나 그림. E4 F24 미리보기 카드 제목. E1 조건부 표시는 켜짐과 꺼짐을 둘 다 단언합니다(D156 ①): F18 사주 추천 도장, F20 진행 칸 값 글자, F23 손 동그라미 잘림.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { computeChart, weakestElement, type Chart } from "@myungli/saju";
import { testRoutes } from "../social/src/config/routes.ts";
import { MODEL as HOBBY_MODEL_V1, MODEL_V2 as HOBBY_MODEL } from "../social/src/tests/new-year-hobby/model.ts";
import { HOBBY_TEST_IDS } from "../social/src/tests/new-year-hobby/variants.ts";
import { loadNewYearHobby, variantUi as hobbyUi } from "../social/src/tests/new-year-hobby/load.ts";
import { judgeResolution } from "../social/src/tests/new-year-resolution/judge.ts";
import { loadNewYearResolution, variantUi as resolutionUi } from "../social/src/tests/new-year-resolution/load.ts";
import { MODEL_V2 as RESOLUTION_MODEL } from "../social/src/tests/new-year-resolution/model.ts";
import { RESOLUTION_TEST_IDS, TEST_ID_V2 as RESOLUTION_V2 } from "../social/src/tests/new-year-resolution/variants.ts";
import { answerAll, finishV2, type BirthInput } from "./app-bar.ts";
import { V2_VIEWPORTS } from "./quiz-v2.ts";
import { stubQuizApi } from "./quiz-stats.ts";

const [HOBBY_V1, HOBBY_V2] = HOBBY_TEST_IDS;

test.setTimeout(60_000);

test.beforeEach(async ({ context, page }) => {
  await stubQuizApi(context, null);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const HOBBY_ANSWERS = HOBBY_MODEL.questions.map((question, index) => index % question.choices.length);
/** 신년 목표: 이 답과 생년월일에서 카드 두 장 중 한 장이 사주 대상입니다(시험 안에서 판정으로 확인). */
const RESOLUTION_BIRTH: BirthInput = { date: "1998.05.04", time: "20:06" };
/** 신년 취미: 금 기운이 가장 약한 생년월일(사주 문장에 '금' 손 동그라미, F23). */
const METAL_BIRTH: BirthInput = { date: "1985.02.10", time: "12:00" };

function chartOf(birth: BirthInput): Chart {
  const [year, month, day] = birth.date.split(".").map(Number) as [number, number, number];
  const [hour, minute] = (birth.time ?? "12:00").split(":").map(Number) as [number, number];
  const chart = computeChart({ calendar: "solar", year, month, day, isLeapMonth: false, time: { hour, minute } });
  if (!chart.ok) throw new Error(chart.error);
  return chart.chart;
}

/**
 * 신년 목표: RESOLUTION_BIRTH에서 카드 두 장 중 한 장이 사주 대상(경우 answer 또는 luck)인 답.
 * 점수표가 바뀌어도(AQ6) 시험이 그 경우를 잃지 않게, 문항마다 한 칸씩 민 답 중 첫째를 찾아 씁니다.
 */
const RESOLUTION_ANSWERS: readonly number[] = (() => {
  for (let shift = 0; shift < 12; shift += 1) {
    const answers = RESOLUTION_MODEL.questions.map((choices, index) => (index + shift) % choices.length);
    const { goalCase } = judgeResolution(answers, chartOf(RESOLUTION_BIRTH), RESOLUTION_MODEL);
    if (goalCase === "answer" || goalCase === "luck") return answers;
  }
  throw new Error("카드 한 장만 사주 대상인 답을 찾지 못함");
})();

/** 숨김 속성이 붙은 요소는 어떤 CSS가 와도 그려지지 않습니다(전역 hidden 규칙, #1654). */
async function expectHiddenNeverDrawn(page: Page): Promise<void> {
  const drawn = await page.locator("[hidden]").evaluateAll((elements) =>
    elements.filter((element) => getComputedStyle(element).display !== "none").map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(drawn).toEqual([]);
}

for (const viewport of V2_VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("F18 신년 목표: 사주 추천 도장은 사주 대상 카드에만, 글은 도장 세로 가운데", async ({ page }) => {
      const judgement = judgeResolution(RESOLUTION_ANSWERS, chartOf(RESOLUTION_BIRTH), RESOLUTION_MODEL);
      expect(["answer", "luck"]).toContain(judgement.goalCase);
      const lucky = [judgement.main, judgement.side].map((target) => target === judgement.luck);
      expect(lucky.filter(Boolean)).toHaveLength(1);

      await finishV2(page, testRoutes(RESOLUTION_V2).testPath, RESOLUTION_ANSWERS, RESOLUTION_BIRTH);
      await expect(page.locator("[data-save-image]")).toBeVisible();
      for (const [index, visible] of lucky.entries()) {
        await expect(page.locator(`[data-goal="${index}"] [data-goal-seal]`)).toBeVisible({ visible });
      }
      const seal = page.locator("[data-goal-seal]:visible");
      const offset = await seal.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const text = element.querySelector(".seal-text")?.getBoundingClientRect();
        if (!text) throw new Error("도장 글이 없음");
        return Math.abs(text.top + text.height / 2 - (box.top + box.height / 2));
      });
      expect(offset).toBeLessThan(1);
      await expectHiddenNeverDrawn(page);
    });

    test("F18 신년 목표: 생년월일 없음이면 도장이 없음", async ({ page }) => {
      await finishV2(page, testRoutes(RESOLUTION_V2).testPath, RESOLUTION_ANSWERS, null);
      await expect(page.locator("[data-save-image]")).toBeVisible();
      await expect(page.locator("[data-goal-seal]")).toHaveCount(2);
      await expect(page.locator("[data-goal-seal]:visible")).toHaveCount(0);
      await expectHiddenNeverDrawn(page);
    });

    test("F23 신년 취미: 사주 문장의 손 동그라미가 문장 칸에 잘리지 않음", async ({ page }) => {
      expect(weakestElement(chartOf(METAL_BIRTH).elements)).toBe("metal");
      await finishV2(page, testRoutes(HOBBY_V2).testPath, HOBBY_ANSWERS, METAL_BIRTH);
      const circle = page.locator("[data-saju-line] .circle");
      await expect(circle).toHaveText("금");
      await page.evaluate(() => document.fonts.ready);
      const outside = await circle.evaluate((element) => {
        const ring = getComputedStyle(element, "::after");
        const box = element.getBoundingClientRect();
        const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map((side) => Number.parseFloat(ring.getPropertyValue(side))) as [number, number, number, number];
        const drawn = { top: box.top + top, right: box.right - right, bottom: box.bottom - bottom, left: box.left + left };
        // 넘침을 자르는 가장 가까운 조상(글 자리 문장 칸)의 안쪽 상자
        let clip: Element | null = element.parentElement;
        while (clip && getComputedStyle(clip).overflow === "visible") clip = clip.parentElement;
        if (!clip) return 0;
        const area = clip.getBoundingClientRect();
        return Math.max(area.top - drawn.top, drawn.right - area.right, drawn.bottom - area.bottom, area.left - drawn.left, 0);
      });
      expect(outside).toBeLessThanOrEqual(0.5);
    });
  });
}

/** F19 안내 자리(design v2.md 5절): 다시 하기 아래 간격, 글자 크기. */
const NOTICES = [
  { name: "신년 목표", testId: RESOLUTION_V2, answers: RESOLUTION_ANSWERS, birth: RESOLUTION_BIRTH, notice: "[data-slot='luck.notice']", retry: ".again", gap: 20, size: "12px" },
  { name: "신년 취미", testId: HOBBY_V2, answers: HOBBY_ANSWERS, birth: METAL_BIRTH, notice: "[data-slot='saju.notice']", retry: "[data-when='mine'] .btn.quiet", gap: 34, size: "11px" },
] as const;

for (const quiz of NOTICES) {
  test.describe(`F19 ${quiz.name}: 공개 라이브러리 안내는 결과지 맨 아래 작은 글자`, () => {
    test("생년월일 있음: 다시 하기 아래에 하나만, 사주 칸 안에는 없음", async ({ page }) => {
      await finishV2(page, testRoutes(quiz.testId).testPath, quiz.answers, quiz.birth);
      await expect(page.locator("[data-save-image]")).toBeVisible();
      const notice = page.locator(quiz.notice);
      await expect(notice).toHaveCount(1);
      await expect(notice).toBeVisible();
      await expect(notice).toHaveCSS("font-size", quiz.size);
      await expect(notice).toHaveCSS("text-align", "center");
      const [retryBox, noticeBox] = [await page.locator(quiz.retry).boundingBox(), await notice.boundingBox()];
      if (!retryBox || !noticeBox) throw new Error("다시 하기나 안내 상자가 없음");
      expect(noticeBox.y - (retryBox.y + retryBox.height)).toBeGreaterThanOrEqual(quiz.gap - 1);
      // 안내 뒤에는 보이는 글이 없음(결과지 맨 아래, 앱 막대 빼고)
      const after = await notice.evaluate((element) => {
        const main = element.closest("main");
        const rest = [...(main?.querySelectorAll("*") ?? [])].filter((other) => element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
        return rest.filter((other) => !other.closest("[hidden]") && other.textContent?.trim()).length;
      });
      expect(after).toBe(0);
    });

    test("생년월일 없음: 안내가 없음", async ({ page }) => {
      await finishV2(page, testRoutes(quiz.testId).testPath, quiz.answers, null);
      await expect(page.locator("[data-save-image]")).toBeVisible();
      await expect(page.locator(quiz.notice)).toBeHidden();
      await expectHiddenNeverDrawn(page);
    });
  });
}

test.describe("F20 신년 취미 진행 칸: 조건 값이 글자로 그려지지 않음", () => {
  for (const [testId, birthFirst] of [[HOBBY_V1, true], [HOBBY_V2, false]] as const) {
    test(`${testId}: 진행 칸에 글자가 없고 생년월일 점은 ${birthFirst ? "맨 앞" : "맨 뒤"} 하나`, async ({ page }) => {
      await page.goto(testRoutes(testId).testPath);
      // v1은 시작 버튼이 생년월일 장으로, v2는 첫 문항으로 갑니다.
      await page.locator("[data-view='start'] [data-go]").click();
      if (testId === HOBBY_V1) await page.locator("[data-about-skip]").click();
      const progress = page.locator("[data-view='q'] .qprog");
      await expect(progress).toBeVisible();
      await expect(progress).toHaveText("");
      const dot = progress.locator("[data-q-about]");
      await expect(dot).toHaveCount(1);
      expect(await dot.evaluate((element) => (element.previousElementSibling === null ? "first" : element.nextElementSibling === null ? "last" : "middle"))).toBe(birthFirst ? "first" : "last");
    });
  }
});

test.describe("F24 미리보기 카드 제목", () => {
  test("신년 목표 v2 결과는 \"결과 이름 | 테스트 이름\"으로 페이지 제목과 같고, 신년 취미 v2와 같은 짜임", async ({ page }) => {
    const resolutionId = judgeResolution(RESOLUTION_ANSWERS, null, RESOLUTION_MODEL).resultId;
    for (const { testId, resultId, content } of [
      { testId: RESOLUTION_V2, resultId: resolutionId, content: loadNewYearResolution(RESOLUTION_V2) },
      { testId: HOBBY_V2, resultId: loadNewYearHobby(HOBBY_V2).results[0]?.id ?? "", content: loadNewYearHobby(HOBBY_V2) },
    ]) {
      const name = content.results.find((result) => result.id === resultId)?.name ?? "";
      expect(name).not.toBe("");
      await page.goto(testRoutes(testId).resultPath(resultId));
      const expected = `${name} | ${content.ui.title}`;
      await expect(page).toHaveTitle(expected);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", expected);
    }
  });

  test("신년 목표 v1 결과는 그대로 결과 이름만(AQ5 범위 밖)", async ({ page }) => {
    const [v1] = RESOLUTION_TEST_IDS;
    const content = loadNewYearResolution(v1);
    const result = content.results[0];
    if (!result) throw new Error("신년 목표 v1 결과가 없음");
    await page.goto(testRoutes(v1).resultPath(result.id));
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", result.name);
  });
});
/** E3 진행 칸(design v2.md 4절): 두 v2 테스트의 문항 화면과 생년월일 장. */
const PROGRESS = [
  {
    name: "신년 목표",
    testId: RESOLUTION_V2,
    answers: RESOLUTION_ANSWERS,
    row: ".rprog-dots",
    birthText: resolutionUi(loadNewYearResolution(RESOLUTION_V2).ui, "progressBirth"),
    /** 생년월일 칸 넣음 채움(진한 빨강 #e5484d). */
    birthFill: "rgb(229, 72, 77)" as string | null,
  },
  { name: "신년 취미", testId: HOBBY_V2, answers: HOBBY_ANSWERS, row: ".qprog", birthText: hobbyUi(loadNewYearHobby(HOBBY_V2).ui, "progressBirth"), birthFill: null },
] as const;

/** 진행 칸 줄의 칸마다: 원인지, 지금 위치인지, 누를 수 있는지, 채움 색, 칸 위에 겹쳐 그린 것(보이는 SVG, ::before, ::after, 바깥 그림자). */
async function progressCells(page: Page, view: "q" | "about", row: string) {
  return page.locator(`[data-view='${view}'] ${row}`).evaluate((element) => {
    const painted = (style: CSSStyleDeclaration): boolean =>
      style.content !== "none" && (style.backgroundColor !== "rgba(0, 0, 0, 0)" || Number.parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== "none" || style.backgroundImage !== "none");
    return {
      text: element.textContent ?? "",
      // 보이는 도형이 줄 오른쪽을 넘는 만큼(칸의 누름 자리 ::after는 안 보이므로 재지 않음)
      overflow: Math.max(...[...element.querySelectorAll("i")].map((shape) => shape.getBoundingClientRect().right)) - element.getBoundingClientRect().right,
      cells: [...element.children].map((cell) => {
        const shape = cell.querySelector("i");
        if (!shape) throw new Error("칸 도형이 없음");
        const style = getComputedStyle(shape);
        const overlays = [
          ...[...cell.querySelectorAll("svg")].filter((svg) => getComputedStyle(svg).display !== "none").map(() => "svg"),
          ...[cell, shape].flatMap((part) => (["::before", "::after"] as const).filter((pseudo) => painted(getComputedStyle(part, pseudo))).map((pseudo) => pseudo)),
          ...style.boxShadow.split(/,(?![^(]*\))/).filter((shadow) => shadow !== "none" && !shadow.includes("inset")).map(() => "outer-shadow"),
        ];
        return {
          birth: cell.hasAttribute("data-q-about"),
          round: style.borderRadius === "50%",
          current: cell.getAttribute("aria-current") === "step",
          disabled: (cell as HTMLButtonElement).disabled,
          done: cell.classList.contains("done"),
          fill: style.backgroundColor,
          overlays,
        };
      }),
    };
  });
}

for (const viewport of V2_VIEWPORTS) {
  for (const quiz of PROGRESS) {
    test.describe(`E3 ${quiz.name} 진행 칸 ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });

      test("문항 화면: 문항 12칸 + 맨 뒤 생년월일 원, 지금 칸만 바뀌고 겹친 도형 없음, 줄이 넘치지 않음", async ({ page }) => {
        await page.goto(testRoutes(quiz.testId).testPath);
        await page.locator("[data-view='start'] [data-go='q']").click();
        await answerAll(page, quiz.answers.slice(0, 2));
        await expect(page.locator('[data-question="2"]')).toBeVisible();
        const { text, overflow, cells } = await progressCells(page, "q", quiz.row);
        expect(text).toBe("");
        expect(overflow).toBeLessThanOrEqual(0.5);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        expect(cells).toHaveLength(quiz.answers.length + 1);
        expect(cells.map((cell) => cell.birth)).toEqual([...quiz.answers.map(() => false), true]);
        expect(cells.map((cell) => cell.round)).toEqual([...quiz.answers.map(() => false), true]);
        expect(cells.map((cell) => cell.current)).toEqual(cells.map((_, index) => index === 2));
        expect(cells.map((cell) => cell.done)).toEqual(cells.map((_, index) => index < 2));
        // 답한 칸과 그다음 안 한 칸까지만 누를 수 있고, 생년월일 칸은 다 답하기 전에는 못 누름
        expect(cells.map((cell) => cell.disabled)).toEqual(cells.map((_, index) => index > 2));
        for (const cell of cells) expect(cell.overlays).toEqual([]);
      });

      test("생년월일 장: 같은 자리에 같은 줄, 생년월일 칸이 지금 위치, 맞는 날짜면 채움, 문항으로 갔다 와도 채움", async ({ page }) => {
        await page.goto(testRoutes(quiz.testId).testPath);
        await page.locator("[data-view='start'] [data-go='q']").click();
        await answerAll(page, quiz.answers.slice(0, -1));
        const lastIndex = quiz.answers.length - 1;
        await expect(page.locator(`[data-question="${lastIndex}"]`)).toBeVisible();
        const questionRow = await page.locator(`[data-view='q'] ${quiz.row}`).boundingBox();
        await page.locator(`[data-question="${lastIndex}"] [data-option="${quiz.answers[lastIndex]}"]`).click();
        const about = page.locator("[data-view='about']");
        await expect(about).toBeVisible();
        const aboutRow = await about.locator(quiz.row).boundingBox();
        if (!questionRow || !aboutRow) throw new Error("진행 칸 줄 상자가 없음");
        for (const key of ["x", "y", "width", "height"] as const) expect(Math.abs(aboutRow[key] - questionRow[key])).toBeLessThanOrEqual(1);

        let state = await progressCells(page, "about", quiz.row);
        expect(state.text).toBe("");
        expect(state.cells.map((cell) => cell.current)).toEqual(state.cells.map((cell) => cell.birth));
        expect(state.cells.every((cell) => !cell.disabled)).toBe(true);
        expect(state.cells.map((cell) => cell.done)).toEqual(state.cells.map((cell) => !cell.birth));
        for (const cell of state.cells) expect(cell.overlays).toEqual([]);
        await expect(about.locator("[data-q-progress]")).toHaveText(quiz.birthText);
        await expect(about.locator("[data-q-about]")).toHaveAccessibleName(loadLabel(quiz.testId));

        // 틀린 날짜는 안 함, 맞는 날짜는 채움
        await page.locator("#about-date").fill("1990.02.30");
        state = await progressCells(page, "about", quiz.row);
        expect(state.cells.at(-1)?.done).toBe(false);
        await page.locator("#about-date").fill(RESOLUTION_BIRTH.date);
        state = await progressCells(page, "about", quiz.row);
        const birthCell = state.cells.at(-1);
        expect(birthCell?.done).toBe(true);
        expect(birthCell?.fill).toBe(quiz.birthFill ?? state.cells[0]?.fill);

        // 생년월일 장에서 문항 칸을 누르면 그 문항(답 그대로), 생년월일 칸을 누르면 다시 생년월일 장(채움 그대로)
        await about.locator(`[data-q-jump="${lastIndex}"]`).click();
        const last = page.locator(`[data-question="${lastIndex}"]`);
        await expect(last).toBeVisible();
        await expect(last.locator(`[data-option="${quiz.answers[lastIndex]}"]`)).toHaveAttribute("aria-checked", "true");
        state = await progressCells(page, "q", quiz.row);
        expect(state.cells.at(-1)).toMatchObject({ done: true, disabled: false, current: false });
        await page.locator("[data-view='q'] [data-q-about]").click();
        await expect(about).toBeVisible();
        await expect(page.locator("#about-date")).toHaveValue(RESOLUTION_BIRTH.date);
        state = await progressCells(page, "about", quiz.row);
        expect(state.cells.at(-1)).toMatchObject({ done: true, current: true });
      });
    });
  }
}

/** 생년월일 칸 읽기 이름(writing `progressBirthLabel`). */
function loadLabel(testId: string): string {
  return testId === RESOLUTION_V2 ? loadNewYearResolution(RESOLUTION_V2).ui.progressBirthLabel : loadNewYearHobby(HOBBY_V2).ui.progressBirthLabel;
}

for (const viewport of V2_VIEWPORTS) {
  test.describe(`F21 신년 취미 추천 이유 목록 ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    for (const birth of [METAL_BIRTH, null]) {
      test(`점이 글 칸 안에 항목마다 하나 보이고, 꺾인 줄은 매달린 들여쓰기(생년월일 ${birth ? "있음" : "없음"})`, async ({ page }) => {
        await finishV2(page, testRoutes(HOBBY_V2).testPath, HOBBY_ANSWERS, birth);
        await expect(page.locator("[data-save-image]")).toBeVisible();
        const list = page.locator("[data-why]");
        await expect(list.locator("li:visible")).toHaveCount((await list.locator("li:not(.saju-li)").count()) + (birth ? 1 : 0));
        await page.evaluate(() => document.fonts.ready);
        const items = await list.evaluate((element) => {
          const listBox = element.getBoundingClientRect();
          return [...element.querySelectorAll("li")]
            .filter((item) => !item.hidden)
            .map((item) => {
              const box = item.getBoundingClientRect();
              const dot = getComputedStyle(item, "::before");
              const left = box.left + Number.parseFloat(dot.left);
              const range = document.createRange();
              range.selectNodeContents(item);
              const lineStarts = [...new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)))].map((top) =>
                Math.min(...[...range.getClientRects()].filter((rect) => Math.round(rect.top) === top).map((rect) => rect.left)),
              );
              return {
                dot: { width: Number.parseFloat(dot.width), height: Number.parseFloat(dot.height), opacity: Number(dot.opacity), content: dot.content, insideList: left >= listBox.left - 0.5, right: left + Number.parseFloat(dot.width) },
                lineStarts,
              };
            });
        });
        expect(items.length).toBeGreaterThan(1);
        for (const item of items) {
          expect(item.dot.content).not.toBe("none");
          expect(item.dot.width).toBeGreaterThan(0);
          expect(item.dot.height).toBeGreaterThan(0);
          expect(item.dot.opacity).toBe(1);
          expect(item.dot.insideList).toBe(true);
          // 글은 점 오른쪽에서 시작하고, 꺾인 줄의 시작은 첫 줄과 같음
          const [first, ...rest] = item.lineStarts;
          if (first === undefined) throw new Error("항목 글이 없음");
          expect(first).toBeGreaterThanOrEqual(item.dot.right);
          for (const start of rest) expect(Math.abs(start - first)).toBeLessThanOrEqual(1);
        }
        // 꺾이는 항목이 없는 폭에서도 매달린 들여쓰기를 보도록, 첫 항목을 본뜬 긴 항목을 잠시 붙여 잽니다.
        const probe = await list.evaluate((element) => {
          const source = element.querySelector("li:not(.saju-li)");
          if (!source) throw new Error("항목이 없음");
          const item = source.cloneNode() as HTMLElement;
          item.textContent = "가나다라마바사 아자차카타파하 ".repeat(4);
          element.append(item);
          const range = document.createRange();
          range.selectNodeContents(item);
          const rects = [...range.getClientRects()].filter((rect) => rect.width > 0);
          const tops = [...new Set(rects.map((rect) => Math.round(rect.top)))];
          const starts = tops.map((top) => Math.min(...rects.filter((rect) => Math.round(rect.top) === top).map((rect) => rect.left)));
          item.remove();
          return starts;
        });
        expect(probe.length).toBeGreaterThan(1);
        for (const start of probe.slice(1)) expect(Math.abs(start - (probe[0] ?? 0))).toBeLessThanOrEqual(1);
      });
    }
  });
}

/** 끝이 있는 움직임이 모두 끝날 때까지 기다립니다(무한 반복 움직임은 뺌). */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // 방금 붙은 .go의 움직임이 만들어지도록 두 프레임을 넘깁니다.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const finite = document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
    await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
  });
}

for (const viewport of V2_VIEWPORTS) {
  for (const motion of ["reduce", "no-preference"] as const) {
    test.describe(`신년 목표 결과지 AQ5 고침 ${viewport.width}x${viewport.height} 움직임 ${motion}`, () => {
      test.use({ viewport });
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ reducedMotion: motion });
      });

      for (const birth of [RESOLUTION_BIRTH, null]) {
        test(`F15 연필이 다음 칸에 덮이지 않고 세로 12 이상 떨어짐(생년월일 ${birth ? "있음" : "없음"})`, async ({ page }) => {
          await finishV2(page, testRoutes(RESOLUTION_V2).testPath, RESOLUTION_ANSWERS, birth);
          await expect(page.locator("[data-save-image]")).toBeVisible();
          const pencil = page.locator(".first-pencil");
          // 칸은 화면에 들어올 때 .go가 붙어 움직임이 시작됩니다(scripts/resolution/reveal.ts). 다 붙은 뒤 움직임이 끝나기를 기다립니다.
          await page.locator(".first-step + .block").scrollIntoViewIfNeeded();
          await pencil.scrollIntoViewIfNeeded();
          await expect(page.locator(".first-step")).toHaveClass(/\bgo\b/);
          for (const item of await page.locator(".first-step + .block .reveal:visible").all()) await expect(item).toHaveClass(/\bgo\b/);
          await settle(page);
          const measured = await pencil.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const next = document.querySelector(".first-step + .block");
            if (!next) throw new Error("1월 첫 주 다음 칸이 없음");
            const boxes = [next, ...next.querySelectorAll("*")]
              .filter((item) => !item.closest("[hidden]"))
              .map((item) => item.getBoundingClientRect())
              .filter((rect) => rect.width > 0 && rect.height > 0);
            const front = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)[0];
            return { gap: Math.min(...boxes.map((rect) => rect.top - box.bottom)), covered: front !== undefined && next.contains(front) };
          });
          expect(measured.gap).toBeGreaterThanOrEqual(12);
          expect(measured.covered).toBe(false);
        });
      }

      test("F18 도장 글 묶음이 원의 가로, 세로 가운데(회전 전, 줄 상자 기준 1px 이하)", async ({ page }) => {
        const judgement = judgeResolution(RESOLUTION_ANSWERS, chartOf(RESOLUTION_BIRTH), RESOLUTION_MODEL);
        const luckyCards = [judgement.main, judgement.side].filter((target) => target === judgement.luck).length;
        await finishV2(page, testRoutes(RESOLUTION_V2).testPath, RESOLUTION_ANSWERS, RESOLUTION_BIRTH);
        await expect(page.locator("[data-save-image]")).toBeVisible();
        await settle(page);
        const seal = page.locator("[data-goal-seal]:visible");
        await expect(seal).toHaveCount(luckyCards);
        const gaps = await seal.evaluate((element) => {
          // 회전과 튀어나오는 움직임을 잠시 끄고 잽니다.
          const style = (element as HTMLElement).style;
          const saved = style.cssText;
          style.setProperty("transform", "none", "important");
          style.setProperty("animation", "none", "important");
          const box = element.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(element.querySelector(".seal-text") ?? element);
          const lines = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
          const group = {
            top: Math.min(...lines.map((rect) => rect.top)),
            bottom: Math.max(...lines.map((rect) => rect.bottom)),
            left: Math.min(...lines.map((rect) => rect.left)),
            right: Math.max(...lines.map((rect) => rect.right)),
          };
          style.cssText = saved;
          return { vertical: Math.abs(group.top - box.top - (box.bottom - group.bottom)), horizontal: Math.abs(group.left - box.left - (box.right - group.right)) };
        });
        expect(gaps.vertical).toBeLessThanOrEqual(1);
        expect(gaps.horizontal).toBeLessThanOrEqual(1);
      });
    });
  }
}

/** 페이지가 canvas에 쓴 글을 모두 모읍니다(그림에 들어간 글을 단언, design 신년 취미 README "친구와 나 그림" 확인). */
async function recordCanvasText(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const drawn: { text: string; top: number; bottom: number }[] = [];
    Object.assign(window, { drawnTexts: drawn });
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text: string, x: number, y: number, maxWidth?: number) {
      // 잉크 상자 위아래(지금 textBaseline 기준 값, 회전 없는 글만 의미 있음)
      const metrics = this.measureText(text);
      drawn.push({ text, top: y - metrics.actualBoundingBoxAscent, bottom: y + metrics.actualBoundingBoxDescent });
      if (maxWidth === undefined) original.call(this, text, x, y);
      else original.call(this, text, x, y, maxWidth);
    };
    // 공유 시트가 없는 브라우저: 내려받기 경로
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  });
}

const squash = (text: string): string => text.replace(/\s+/g, "");
const HOBBY_V2_UI = loadNewYearHobby(HOBBY_V2).ui;
const PAIR_FRIEND = loadNewYearHobby(HOBBY_V2).results[1]?.id ?? "";

for (const viewport of V2_VIEWPORTS) {
  test.describe(`F22 친구와 나 그림 ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("친구와 나 상태에만 버튼이 있고, 누르면 1080x1920 PNG를 내려받으며 그림 글에 사주와 생년월일이 없음", async ({ page }) => {
      await recordCanvasText(page);
      await finishV2(page, `${testRoutes(HOBBY_V2).testPath}?with=${PAIR_FRIEND}`, HOBBY_ANSWERS, METAL_BIRTH);
      await expect(page.locator("[data-when='friend']")).toBeVisible();
      await expect(page.locator("[data-when='birth'] [data-saju-line]")).toBeVisible();
      const button = page.locator("[data-save-pair-image]");
      await expect(button).toHaveCount(1);
      await expect(button).toBeVisible();
      await expect(button).toHaveText(HOBBY_V2_UI.pairSaveImage ?? "");
      // 테두리 버튼(높이 52), 같이 해 볼 일 줄 아래
      const [buttonBox, lineBox] = await Promise.all([button.boundingBox(), page.locator("[data-pair-line]").boundingBox()]);
      expect(buttonBox?.height).toBeGreaterThanOrEqual(52);
      expect((buttonBox?.y ?? 0) - ((lineBox?.y ?? 0) + (lineBox?.height ?? 0))).toBeGreaterThan(0);

      const myId = (await page.locator("[data-result-page]").getAttribute("data-result-id")) ?? "";
      const downloading = page.waitForEvent("download");
      await button.click();
      const download = await downloading;
      expect(download.suggestedFilename()).toBe(`2027-pair-${PAIR_FRIEND}-${myId}.png`);
      const png = readFileSync(await download.path());
      expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
      await expect(page.locator("[data-save-pair-status]")).toHaveText(HOBBY_V2_UI.savedNotice);

      const records = await page.evaluate(() => (window as unknown as { drawnTexts: { text: string; top: number; bottom: number }[] }).drawnTexts);
      const drawn = squash(records.map((record) => record.text).join(""));
      // "우리 궁합"(위 900) 아래에 퍼센트 숫자가 겹치지 않음
      const label = records.find((record) => record.text === HOBBY_V2_UI.pairLabel);
      const percentText = await page.locator("[data-percent]").textContent();
      const number = records.find((record) => record.text === percentText);
      expect(label?.top).toBeGreaterThanOrEqual(899); // 잉크가 글꼴 상자 위로 1px 안쪽 나옴
      expect(number?.top).toBeGreaterThan(label?.bottom ?? Infinity);
      const onScreen = async (selector: string): Promise<string> => squash((await page.locator(selector).first().textContent()) ?? "");
      const testUrl = new URL(testRoutes(HOBBY_V2).testPath, page.url()).href.replace(/^https?:\/\//, "").replace(/\/$/, "");
      for (const expected of [
        await onScreen("[data-friend-name]"),
        await onScreen("[data-my-name]"),
        `${await onScreen("[data-percent]")}%`,
        await onScreen("[data-scale-text]"),
        await onScreen("[data-pair-line]"),
        squash(testUrl),
        squash(HOBBY_V2_UI.imageSource),
      ]) {
        expect(expected.length).toBeGreaterThan(0);
        expect(drawn).toContain(expected.replace(/…$/, ""));
      }
      for (const forbidden of [
        await onScreen("[data-saju-line]"),
        await onScreen("[data-saju-why]"),
        await onScreen("[data-year-line]"),
        "1985",
        "02.10",
      ]) {
        expect(forbidden.length).toBeGreaterThan(0);
        expect(drawn).not.toContain(forbidden);
      }
    });

    test("다른 상태에는 버튼이 DOM에 없음(내 결과, 기본, v1 친구와 나)", async ({ page }) => {
      await finishV2(page, testRoutes(HOBBY_V2).testPath, HOBBY_ANSWERS, METAL_BIRTH);
      await expect(page.locator("[data-save-image]")).toBeVisible();
      await expect(page.locator("[data-when='friend']")).toBeHidden();
      await expect(page.locator("[data-save-pair-image]")).toHaveCount(0);

      await page.goto(testRoutes(HOBBY_V2).resultPath(PAIR_FRIEND));
      await expect(page.locator("[data-result-page]")).toBeVisible();
      await expect(page.locator("[data-save-pair-image]")).toHaveCount(0);

      // v1은 생년월일 장이 앞(건너뜀) 뒤 문항입니다.
      await page.goto(`${testRoutes(HOBBY_V1).testPath}?with=${PAIR_FRIEND}`);
      await page.locator("[data-view='start'] [data-go]").click();
      await page.locator("[data-about-skip]").click();
      await answerAll(page, HOBBY_MODEL_V1.questions.map((question, index) => index % question.choices.length));
      await expect(page.locator("[data-when='friend']")).toBeVisible();
      await expect(page.locator("[data-save-pair-image]")).toHaveCount(0);
      await expect(page.locator("template[data-pair-save-template]")).toHaveCount(0);
    });
  });
}
