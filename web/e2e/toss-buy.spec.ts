// 토스판: 첫 화면, 입력, 구매 전 확인.
import { expect, test } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

test("첫 화면은 server가 답하지 않아도 담긴 것까지 모두 그려짐", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.choose("server", "연결 끊김");
  await toss.reopen();
  await expect(toss.app.getByText(copy("toss-home.load.failed.note"))).toBeVisible();
  await expect(toss.app.getByText("가격 표시")).toBeVisible();
  for (const item of ["days", "glance", "calendar", "months", "topics"] as const) {
    await expect(toss.app.getByRole("heading", { name: copy(`toss-home.inside.item.title.${item}`), exact: true })).toBeVisible();
  }
  await expect(toss.app.locator(".tastes button")).toHaveCount(0);
});

test("빈 채로 다음을 누르면 칸마다 이유가 붙고 첫 칸으로 초점이 감", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.tap(copy("toss-birth.next.cta"));
  const name = toss.app.getByLabel(copy("toss-birth.name.label"));
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(new RegExp(copy("toss-birth.name-empty.error")));
  await expect(toss.app.getByRole("textbox", { name: copy("toss-birth.date.label") })).toHaveAccessibleDescription(new RegExp(copy("toss-birth.date-invalid.error")));
  await expect(toss.app.getByLabel(copy("toss-birth.time.label"))).toHaveAccessibleDescription(new RegExp(copy("toss-birth.time-invalid.error")));
  await expect(toss.app.getByText(copy("toss-birth.gender-empty.error"))).toBeVisible();
});

test("만 14세가 되지 않은 사람은 결제 전에 막음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth();
  await toss.app.getByRole("textbox", { name: copy("toss-birth.date.label") }).fill("20240515");
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.app.getByText(copy("toss-birth.date-too-young.error"))).toBeVisible();
});

test("server가 답하지 않으면 입력에 머물고, 다시 누르면 이어짐", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth();
  await toss.choose("server", "연결 끊김");
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.app.getByText(copy("toss-birth.check-failed.error"))).toBeVisible();
  await toss.choose("server", "리포트 완성");
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.heading(copy("toss-confirm.title.head", { name: "가람" }))).toBeVisible();
});

test("음력, 윤달, 시간 모름, 한국 밖 도시가 확인 화면에 그대로 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth();
  await toss.app.getByRole("radio", { name: copy("toss-birth.calendar.lunar.label") }).check();
  await toss.app.getByRole("checkbox", { name: copy("toss-birth.leap.label") }).check();
  await toss.app.getByRole("checkbox", { name: copy("toss-birth.time.unknown.label") }).check();
  await toss.tap(copy("toss-birth.place.abroad.cta"));
  await toss.app.getByPlaceholder(copy("toss-city.search.hint")).fill("뉴");
  await toss.app.getByRole("button", { name: /뉴욕/ }).click();
  await expect(toss.app.getByText("미국 뉴욕", { exact: true })).toBeVisible();
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.app.getByText(copy("toss-confirm.who.birth.value.leapTimeUnknown", { date: "1990년 5월 15일" }))).toBeVisible();
  await expect(toss.app.getByText("미국 뉴욕", { exact: true })).toBeVisible();
});

test("확인 화면: 보관 기한과 환불이 결제 버튼보다 위이고, 기기에 맞는 환불 안내 하나만 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toConfirm();
  const pay = toss.button(copy("toss-confirm.pay.cta", { price: "가격 표시" }));
  await expect(pay).toBeEnabled();
  const text = await toss.app.locator("body").innerText();
  const order = [copy("toss-confirm.period.head"), copy("toss-confirm.period.left.body.full"), copy("toss-confirm.keep.head"), copy("toss-confirm.refund.body"), copy("toss-confirm.pay.note"), copy("toss-confirm.pay.cta", { price: "가격 표시" })].map((part) => text.indexOf(part));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await expect(toss.app.getByText(copy("toss-confirm.refund.where.body.android"))).toBeVisible();
  await expect(toss.app.getByText(copy("toss-confirm.refund.where.body.ios"))).toHaveCount(0);
  await expect(toss.app.getByRole("link", { name: "support@myungli-diary.app" })).toHaveAttribute("href", "mailto:support@myungli-diary.app");
});

test("같은 사주의 리포트가 있으면 이미 산 것을 먼저 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.buy();
  await toss.reopen();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth("다른이름");
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.heading(copy("toss-same.title.head", { name: "가람" }))).toBeVisible();
  await toss.tap(copy("toss-same.again.cta"));
  await expect(toss.heading(copy("toss-confirm.title.head", { name: "다른이름" }))).toBeVisible();
});

test("음력 윤달로 산 사람이 같은 날을 양력으로 넣어도 이미 산 것을 먼저 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth();
  await toss.app.getByRole("radio", { name: copy("toss-birth.calendar.lunar.label") }).check();
  await toss.app.getByRole("checkbox", { name: copy("toss-birth.leap.label") }).check();
  await toss.tap(copy("toss-birth.next.cta"));
  await toss.pay();
  await expect(toss.heading(copy("toss-making.making.head", { name: "가람" }))).toBeVisible();
  await toss.reopen();
  await toss.tap(copy("toss-home.start.cta"));
  await toss.fillBirth();
  await toss.app.getByRole("textbox", { name: copy("toss-birth.date.label") }).fill("19900707");
  await toss.tap(copy("toss-birth.next.cta"));
  await expect(toss.heading(copy("toss-same.title.head", { name: "가람" }))).toBeVisible();
  await expect(toss.app.getByText(copy("toss-same.calendar.note"))).toBeVisible();
});

for (const width of [320, 390, 430]) {
  for (const scale of [1, 2]) {
    test(`폭 ${String(width)}, 글자 ${String(scale * 100)}%에서 가로로 넘치지 않음`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const toss = new TossApp(page);
      const enlarge = () => toss.app.locator("html").evaluate((html, size) => { html.style.fontSize = `${String(size)}%`; }, scale * 100);
      await toss.open();
      await enlarge();
      await toss.expectNoOverflow();
      await toss.tap(copy("toss-home.start.cta"));
      await toss.tap(copy("toss-birth.next.cta"));
      await toss.expectNoOverflow();
      await toss.fillBirth("가나다라마바사아자차");
      await toss.tap(copy("toss-birth.next.cta"));
      await expect(toss.heading(copy("toss-confirm.title.head", { name: "가나다라마바사아자차" }))).toBeVisible();
      await toss.expectNoOverflow();
      await toss.pay();
      await toss.tap(copy("toss-making.list.cta"));
      await expect(toss.app.getByText(copy("toss-list.row.making.label"))).toBeVisible();
      await toss.expectNoOverflow();
    });
  }
}

test("휴대폰이 어두운 모드여도 밝은 화면 그대로(토스는 라이트 모드만 받음)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const toss = new TossApp(page);
  await toss.open();
  const colors = () => toss.app.locator("body").evaluate((body) => [getComputedStyle(body).backgroundColor, getComputedStyle(body).color]);
  const dark = await colors();
  await page.emulateMedia({ colorScheme: "light" });
  expect(dark).toEqual(await colors());
});

test("늦게 살 때는 결제 전에 남은 날 수를 보임", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-11-15T12:00:00+09:00") });
  const toss = new TossApp(page);
  await toss.open();
  await toss.toConfirm();
  await expect(toss.app.getByText(copy("toss-confirm.period.left.body.late", { n: 82 }))).toBeVisible();
});
