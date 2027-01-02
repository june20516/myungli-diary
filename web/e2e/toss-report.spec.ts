// 토스판: 리포트 본문.
import { expect, test } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

test("항목 띠: 위에 붙고, 누르면 그 항목으로 가며 주소는 그대로", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const strip = toss.app.locator(".strip");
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

test("날짜로 찾기: 등급을 고르면 그 등급의 날짜가 적힌 수만큼 나오고, 조심할 날에만 뜻이 붙음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const grades = toss.app.locator("#calendar .views button");
  const dates = toss.app.locator("#grade .grade-days > span");
  await expect(grades).toHaveCount(3);
  // 표시와 이름이 한 묶음이어야 둘 사이가 벌어집니다.
  await expect(grades.nth(0).locator("span")).toHaveText("아주 잘 풀림");
  await expect(grades.locator("span > .cell")).toHaveCount(3);
  await expect(grades.nth(0)).toHaveAttribute("aria-pressed", "true");
  for (const index of [1, 2, 0]) {
    await grades.nth(index).click();
    await expect(grades.nth(index)).toHaveAttribute("aria-pressed", "true");
    await expect(toss.app.locator("#calendar .views [aria-pressed=true]")).toHaveCount(1);
    await expect(dates).toHaveCount(Number.parseInt(await grades.nth(index).locator("small").innerText()));
    await expect(toss.app.locator("#calendar").getByText(copy("toss-report.calendar.caution.note"))).toHaveCount(index === 2 ? 1 : 0);
  }
});

test("특별한 날: 누르지 않고 이름과 날짜가 모두 보이고, 찾는 길과 풀이로 갈 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const url = await toss.app.locator("html").evaluate(() => location.href);
  const days = toss.app.locator("#days");
  await expect(days.getByRole("button")).toHaveCount(0);
  await expect(days.getByRole("heading", { name: copy("toss-report.special.promise.title") })).toBeVisible();
  await expect(days.getByRole("table").getByRole("rowheader")).not.toHaveCount(0);
  await toss.resize("small-large-text");
  await toss.expectNoOverflow();

  const strip = toss.app.locator(".strip");
  const ways = [[copy("toss-report.special.all.way.label.month"), "by-month"], [`${copy("toss-report.special.promise.title")} ${copy("toss-report.special.all.more.cta.read")}`, "promise"]] as const;
  for (const [name, id] of ways) {
    await days.getByRole("link", { name, exact: true }).click();
    const top = await toss.app.locator(`#${id}`).evaluate((element) => element.getBoundingClientRect().top);
    expect(Math.abs(top - await strip.evaluate((element) => element.getBoundingClientRect().bottom))).toBeLessThan(2);
  }
  expect(await toss.app.locator("html").evaluate(() => location.href)).toBe(url);

  // 표를 내려도 머리 줄이 항목 띠 바로 아래에 붙어 있습니다.
  await toss.resize("normal");
  await days.locator(".year-table tbody tr").nth(8).evaluate((row) => { row.scrollIntoView({ block: "center" }); });
  const headTop = await days.locator(".year-table thead").evaluate((head) => head.getBoundingClientRect().top);
  expect(Math.abs(headTop - await strip.evaluate((element) => element.getBoundingClientRect().bottom))).toBeLessThan(2);
});

test("풀이의 묶음말을 누르면 모아 보는 곳의 그 이름이 메뉴 바로 아래에 오고 초점도 옮겨 감", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  const count = toss.app.locator("#promise .to-dates");
  expect((await count.boundingBox())?.height).toBeGreaterThanOrEqual(40);
  await count.click();
  const entry = toss.app.locator("#dates-promise");
  await expect(entry).toBeFocused();
  const gap = async () => (await entry.evaluate((element) => element.getBoundingClientRect().top)) - (await toss.app.locator(".strip").evaluate((element) => element.getBoundingClientRect().bottom));
  await expect.poll(gap).toBeGreaterThanOrEqual(0);
  expect(await gap()).toBeLessThan(24);
});

test("지원 범위의 끝인 chrome107처럼 toSorted가 없어도 리포트와 파일이 나옴", async ({ page }) => {
  await page.addInitScript(() => {
    for (const method of ["toSorted", "toReversed", "toSpliced", "with"]) Reflect.deleteProperty(Array.prototype, method);
  });
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  await expect(toss.app.locator("#days .blocks > li")).not.toHaveCount(0);
  await expect(toss.app.locator("main .day-page")).toBeVisible();
  await toss.button(copy("toss-report.save.open.cta")).first().click();
  await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), toss.tap(copy("toss-save.file.cta"))]);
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
  await expect(toss.app.locator(".strip")).toBeVisible();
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
