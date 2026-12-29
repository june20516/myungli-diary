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
  for (const [item, heading] of [["calendar", "toss-report.calendar.section.head"], ["months", "toss-report.month.section.head"], ["days", "toss-report.special.section.head"]] as const) {
    const link = strip.getByRole("link", { name: copy(`toss-report.strip.item.label.${item}`) });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "true");
    const top = await toss.heading(copy(heading)).evaluate((element) => element.getBoundingClientRect().top);
    expect(top).toBeGreaterThan(60);
    expect(top).toBeLessThan(110);
    expect(await strip.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(0);
  }
  expect(await toss.app.locator("html").evaluate(() => location.href)).toBe(url);
});

test("열두 달은 하나만 펼쳐져 있고, 모두 펼치고 접을 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const opened = toss.app.locator("details[open]");
  await expect(opened).toHaveCount(1);
  await toss.tap(copy("toss-report.month.toggle.cta.open"));
  await expect(opened).toHaveCount(12);
  await toss.tap(copy("toss-report.month.toggle.cta.close"));
  await expect(opened).toHaveCount(0);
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
    await toss.tap(copy("toss-report.month.toggle.cta.open"));
    await toss.expectNoOverflow();
  });
}
