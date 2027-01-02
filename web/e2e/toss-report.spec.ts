// 토스판: 리포트 본문.
import { expect, test } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

test("항목 띠: 위에 붙고, 누르면 그 항목으로 가며 주소는 그대로", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const strip = toss.app.getByRole("navigation");
  const url = await toss.app.locator("html").evaluate(() => location.href);
  for (const item of ["calendar", "months", "days", "topics", "year", "glance"] as const) {
    const link = strip.getByRole("link", { name: copy(`toss-report.strip.item.label.${item}`), exact: true });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "true");
    const stripBox = await strip.evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect);
    expect(Math.round(stripBox.top)).toBe(0);
    const top = await toss.app.locator(`#${item}`).evaluate((element) => element.getBoundingClientRect().top);
    expect(Math.abs(top - stripBox.bottom)).toBeLessThan(2);
  }
  expect(await toss.app.locator("html").evaluate(() => location.href)).toBe(url);
});

test("열두 달: 달을 고르면 그달의 글이 나오고, 끝의 버튼으로 넘기면 새 글의 처음부터 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const months = toss.app.getByRole("group", { name: copy("toss-report.month.section.head") }).getByRole("button");
  const head = toss.app.locator("#month h3");
  await expect(months).toHaveCount(12);
  await expect(months.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(toss.button(copy("toss-report.month.prev.cta"))).toBeDisabled();
  await months.nth(8).click();
  await expect(months.nth(8)).toHaveAttribute("aria-pressed", "true");
  await expect(head).toHaveText(/^10월 \d+일 ~ 11월 \d+일$/);
  await toss.tap(copy("toss-report.month.next.cta"));
  await expect(head).toHaveText(/^11월 \d+일 ~ 12월 \d+일$/);
  await expect(head).toBeInViewport({ ratio: 1 });
  await months.nth(11).click();
  await expect(toss.button(copy("toss-report.month.next.cta"))).toBeDisabled();
});

test("달력: 등급이나 특별한 날을 누르면 그 날만 남고 날짜가 글로도 나오며, 다시 누르면 돌아옴", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const lit = toss.app.locator(".sheet366 .day.lit");
  const marks = toss.app.locator(".marks button");
  // 등급 넷, 가장 좋은 날, 여행, 약속의 날, 날짜가 있는 이름표 셋
  await expect(marks).toHaveCount(10);
  for (const [index, days, firstLine] of [[4, 1, "10월24일"], [5, 4, "5월21일, 22일, 23일, 24일"], [7, 22, "2월14일, 26일"], [9, 11, "2월13일"]] as const) {
    await marks.nth(index).click();
    await expect(marks.nth(index)).toHaveAttribute("aria-pressed", "true");
    await expect(lit).toHaveCount(days);
    await expect(toss.app.locator("#found p").first()).toHaveText(firstLine);
  }
  await marks.nth(0).click();
  const [count] = /\d+/.exec(await marks.nth(0).innerText()) ?? [];
  await expect(lit).toHaveCount(Number(count));
  await marks.nth(0).click();
  await expect(lit).toHaveCount(0);
  await expect(toss.app.locator("#found p")).toHaveCount(0);
});

test("특별한 날: 이름을 누르면 그 풀이로 가고, 월별로 보면 고른 달의 날짜와 이름이 나옴", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const url = await toss.app.locator("html").evaluate(() => location.href);
  const days = toss.app.locator("#days");
  await days.getByRole("link", { name: copy("toss-report.special.promise.title") }).click();
  const top = await toss.app.locator("#promise").evaluate((element) => element.getBoundingClientRect().top);
  const strip = await toss.app.getByRole("navigation").evaluate((element) => element.getBoundingClientRect().bottom);
  expect(Math.abs(top - strip)).toBeLessThan(2);
  expect(await toss.app.locator("html").evaluate(() => location.href)).toBe(url);

  await toss.tap(copy("toss-report.special.all.view.label.month"));
  await expect(days.getByRole("link")).toHaveCount(0);
  const months = days.locator(".month-row button");
  await expect(months).toHaveCount(12);
  await months.filter({ hasText: /^4월/ }).click();
  await expect(days.locator(".month-panel h3")).toHaveText("4월");
  await expect(days.locator(".month-panel .care-group")).toHaveCount(1);
  await toss.resize("small-large-text");
  await toss.expectNoOverflow();
  await toss.tap(copy("toss-report.special.all.view.label.kind"));
  await toss.expectNoOverflow();
});

test("입력 화면의 고르기는 본문의 달 고르기와 섞이지 않음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await expect(toss.app.locator(".form .pick").first()).toHaveCSS("display", "flex");
});

test("리포트에서 지우면 목록으로 가고, 뒤로 가도 다시 열리지 않음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  await expect(toss.app.getByText("TEST00000001")).toBeVisible();
  await toss.tap(copy("toss-report.delete.cta"));
  await toss.app.getByRole("alertdialog").getByRole("button", { name: copy("toss-delete.confirm.cta") }).click();
  await expect(toss.app.getByText(copy("toss-delete.deleted.toast"))).toBeVisible();
  await expect(toss.app.getByText(copy("toss-list.empty.body"))).toBeVisible();
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
});

test("받지 못하면 다시 불러올 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  await toss.back();
  const row = toss.readyRow();
  await expect(row).toBeVisible();
  await toss.choose("server", "연결 끊김");
  await row.click();
  await expect(toss.app.getByText(copy("toss-report.load-failed.body"))).toBeVisible();
  await toss.choose("server", "리포트 완성");
  await toss.tap(copy("toss-report.retry.cta"));
  await expect(toss.app.getByRole("navigation")).toBeVisible();
});

for (const [width, scale] of [[320, 1], [320, 2], [390, 1], [430, 2]] as const) {
  test(`폭 ${String(width)}, 글자 ${String(scale * 100)}%에서 리포트가 가로로 넘치지 않음`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const toss = new TossApp(page);
    await toss.open();
    await toss.toReport();
    await toss.app.locator("html").evaluate((html, size) => { html.style.fontSize = `${String(size)}%`; }, scale * 100);
    await toss.expectNoOverflow();
  });
}
