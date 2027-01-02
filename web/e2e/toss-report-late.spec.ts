// 토스판: 만든 때와 특별한 날에 따라 달라지는 리포트. 화면과 파일, 공유 그림에 제목이나 빈 자리만 남지 않는지 봅니다.
import { expect, test, type Page } from "@playwright/test";
import type { ReportKind } from "../toss/preview/report-kinds.ts";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

async function openReport(page: Page, report: ReportKind, madeAt: string): Promise<TossApp> {
  await page.clock.install({ time: new Date(`${madeAt}T12:00:00+09:00`) });
  const toss = new TossApp(page);
  await toss.open("off", report);
  await toss.toReport();
  return toss;
}

const stripItems = (toss: TossApp) => toss.app.getByRole("navigation").getByRole("link").allInnerTexts();
const itemLabels = (...items: readonly ("glance" | "year" | "topics" | "months" | "calendar" | "days")[]) => items.map((item) => copy(`toss-report.strip.item.label.${item}`));

/** 글도 그림도 없이 자리만 남은 곳 */
const emptyPlaces = (toss: TossApp) => toss.app.locator("main").evaluate((main) =>
  [...main.querySelectorAll("section, h2, h3, p, ul, .marks:not(:empty), .head, .band")]
    .filter((place) => (place.textContent ?? "").trim() === "" && place.querySelector("svg, img") === null)
    .map((place) => place.outerHTML.slice(0, 120)));

async function expectSaved(page: Page, toss: TossApp): Promise<void> {
  for (const button of ["toss-save.file.cta", "toss-save.image.cta"] as const) {
    await toss.button(copy("toss-report.save.open.cta")).first().click();
    const [download] = await Promise.all([page.waitForEvent("download"), toss.tap(copy(button))]);
    expect(await download.failure()).toBeNull();
    await expect(toss.heading(copy("toss-save.title.head"))).toBeHidden();
  }
}

for (const [report, madeAt, remaining] of [["july", "2027-07-01", 8], ["november", "2027-11-15", 3], ["noGoodLeft", "2027-11-15", 3], ["nothingSpecial", "2028-02-01", 1]] as const) {
  test(`${madeAt}에 만든 리포트(${report}): 남은 달 ${String(remaining)}개가 먼저이고 지나온 달은 따로 모임`, async ({ page }) => {
    const toss = await openReport(page, report, madeAt);
    const months = toss.app.getByRole("group", { name: copy("toss-report.month.section.head") }).getByRole("button");
    const past = toss.app.locator(".pick.gone button");
    await expect(past).toHaveCount(12 - remaining);
    // 셋 이하이면 고르지 않고 모두 펼칩니다.
    await expect(months).toHaveCount(remaining > 3 ? remaining : 0);
    await expect(toss.app.locator(".month-head")).toHaveCount(remaining > 3 ? 1 : remaining);
    await expect(toss.app.locator(".past-month")).toHaveCount(0);
    await past.first().click();
    await expect(toss.app.locator(".past-month .name")).toHaveText(/^2월 4일/);
    await expect(past.first()).toHaveAttribute("aria-pressed", "true");
    // 지나온 달을 골라도 남은 달은 그대로입니다.
    await expect(toss.app.locator(".month-head")).toHaveCount(remaining > 3 ? 1 : remaining);
    expect(await emptyPlaces(toss)).toEqual([]);
    await toss.expectNoOverflow();
    await expectSaved(page, toss);
  });
}

test("특별한 날이 하나도 없는 리포트: 장, 항목 띠의 칸, 달력의 버튼 줄이 없음", async ({ page }) => {
  const toss = await openReport(page, "nothingSpecial", "2028-02-01");
  expect(await stripItems(toss)).toEqual(itemLabels("glance", "year", "topics", "months", "calendar"));
  await expect(toss.app.getByText(copy("toss-report.special.section.head"), { exact: true })).toHaveCount(0);
  await expect(toss.app.locator(".marks")).toHaveCount(1);
});

test("가장 좋은 날만 없는 리포트: 나머지 특별한 날은 그대로", async ({ page }) => {
  const toss = await openReport(page, "noBest", "2027-01-20");
  await expect(toss.app.getByText(copy("toss-report.special.best.title"))).toHaveCount(0);
  await expect(toss.app.locator(".marks button")).toHaveCount(9);
  expect(await emptyPlaces(toss)).toEqual([]);
  await expectSaved(page, toss);
});

test("가장 좋은 날이 2028년인 리포트: 제목과 날짜가 해를 바르게 말함", async ({ page }) => {
  const toss = await openReport(page, "bestIn2028", "2027-01-20");
  await expect(toss.app.getByText(copy("toss-report.special.best.title"))).toHaveCount(0);
  await expect(toss.app.getByText("2028년 1월 13일(목)", { exact: true }).first()).toBeVisible();
  await toss.app.getByRole("button", { name: copy("toss-report.special.best.next.title") }).click();
  await expect(toss.app.locator("#found p")).toHaveText("2028년 1월13일");
});

test("비슷한 달과 이어지는 때가 모두 있는 리포트: 달력에서 이어지는 때의 날이 모두 켜짐", async ({ page }) => {
  const toss = await openReport(page, "similar", "2027-01-20");
  // 등급 넷의 줄 다음이 특별한 날의 줄이고, 이름표 넷은 가장 좋은 날, 여행, 약속의 날 다음입니다.
  await toss.app.locator(".marks").nth(1).locator("button").nth(3 + 3).click();
  await expect(toss.app.locator("#found p")).toHaveCount(7);
  await expect(toss.app.locator(".sheet366 .day.lit")).toHaveCount(42);
  expect(await emptyPlaces(toss)).toEqual([]);
  await toss.expectNoOverflow();
  await expectSaved(page, toss);
});

for (const [report, madeAt] of [["similar", "2027-01-20"], ["earth", "2027-01-20"], ["july", "2027-07-01"], ["november", "2027-11-15"], ["noGoodLeft", "2027-11-15"]] as const) {
  test(`폭 320에 글자 200%인 리포트(${report}): 가로로 넘치지 않음`, async ({ page }) => {
    const toss = await openReport(page, report, madeAt);
    await toss.resize("small-large-text");
    await toss.expectNoOverflow();
  });
}

test("한눈에가 없는 앞 리포트: 항목 띠가 한 해부터이고 빈 자리가 없음", async ({ page }) => {
  const toss = await openReport(page, "old", "2027-01-20");
  expect(await stripItems(toss)).toEqual(itemLabels("year", "topics", "months", "calendar", "days"));
  expect(await emptyPlaces(toss)).toEqual([]);
  await expectSaved(page, toss);
});

test("특별한 날이 없으면 첫머리의 위 막대가 장면 수와 같고, 마지막 장면에 소품이 없음", async ({ page }) => {
  await page.clock.install({ time: new Date("2028-02-01T12:00:00+09:00") });
  const toss = new TossApp(page);
  await toss.open("default", "nothingSpecial");
  await toss.choose("첫머리", "멈춘 그림");
  await toss.buy();
  await expect(toss.button(copy("toss-story.skip.cta"))).toBeVisible({ timeout: 15_000 });
  await expect(toss.app.locator(".steps i")).toHaveCount(4);
  for (let scene = 1; scene < 4; scene++) await toss.tap(copy("toss-story.next.cta"));
  await expect(toss.button(copy("toss-story.finish.cta"))).toBeVisible();
  await expect(toss.app.locator(".story .prop")).toHaveCount(0);
  await toss.expectNoOverflow();
});
