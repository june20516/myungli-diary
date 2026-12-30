// 토스판: 결제 뒤 상태, 만드는 중, 목록. spec 5절의 "이어 주기"와 "오류" 표를 따라갑니다.
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { STATE_KEY } from "../toss/preview/shared.ts";
import type { NewYearReport } from "../toss/src/report/types.ts";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

test.beforeEach(async ({ page }) => { await new TossApp(page).open(); });

test("결제하면 리포트가 만들어지고, 리포트에서 뒤로 가면 첫 화면", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.buy();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
  await expect(toss.readyRow()).toBeVisible();
});

async function exampleTitle(): Promise<string> {
  const { newYear } = JSON.parse(await readFile(new URL("../../server/api/examples/new-year-report-me.json", import.meta.url), "utf8")) as { newYear: Pick<NewYearReport, "theme"> };
  return newYear.theme.title.segments.map(({ text }) => text).join("");
}

test("첫 화면과 목록의 줄에 그해의 제목이 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.toReport();
  await toss.back();
  const row = toss.app.locator(".row");
  await expect(row.locator(".theme")).toHaveText(await exampleTitle());
  await toss.tap(copy("toss-home.reports.all.cta"));
  await expect(toss.heading(copy("toss-list.title.head"))).toBeVisible();
  await expect(row.locator(".theme")).toHaveText(await exampleTitle());
});

/** 목록의 줄을 그릴 때 쓰는 날짜 함수를 망가뜨립니다. 돌려주는 함수로 되살립니다. */
async function breakRows(toss: TossApp): Promise<() => Promise<void>> {
  const body = toss.app.locator("body");
  await body.evaluate(() => {
    const original = Intl.DateTimeFormat;
    Object.assign(window, { restoreRows: () => { Intl.DateTimeFormat = original; } });
    Intl.DateTimeFormat = (() => { throw new Error("시험: 그리다가 오류"); }) as unknown as typeof Intl.DateTimeFormat;
  });
  return () => body.evaluate(() => { (window as unknown as { restoreRows: () => void }).restoreRows(); });
}

test("그리다가 오류가 나면 빈 화면 대신 다시 열 수 있고, 뒤로 가면 앞 화면이 열림", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.toReport();
  await toss.back();
  const broken = toss.app.getByText(copy("toss-list.load-failed.body"));

  let restore = await breakRows(toss);
  await toss.tap(copy("toss-home.reports.all.cta"));
  await expect(broken).toBeVisible();
  await toss.tap(copy("toss-list.retry.cta"));
  await expect(broken).toBeVisible();
  await restore();
  await toss.tap(copy("toss-list.retry.cta"));
  await expect(toss.heading(copy("toss-list.title.head"))).toBeVisible();
  await expect(toss.readyRow()).toBeVisible();

  await toss.back();
  await expect(toss.readyRow()).toBeVisible();
  restore = await breakRows(toss);
  await toss.tap(copy("toss-home.reports.all.cta"));
  await expect(broken).toBeVisible();
  await restore();
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
  await expect(toss.readyRow()).toBeVisible();
});

test("취소하면 확인 화면에 그대로 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "사용자가 취소");
  await toss.toConfirm();
  await toss.pay();
  await expect(toss.button(copy("toss-confirm.pay.cta", { price: "가격 표시" }))).toBeEnabled();
});

const LOCKED_PAY = copy("toss-confirm.pay.cta", { price: "" }).trim();
const PAY = copy("toss-confirm.pay.cta", { price: "가격 표시" });
const payNote = (toss: TossApp) => toss.app.getByText(copy("toss-confirm.pay.note"));

test("살 수 없는 기기나 계정이면 버튼을 잠그고 바로 위에 이유를 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "살 수 없는 기기나 계정");
  await toss.toConfirm();
  await toss.pay();
  await toss.expectNoticeByButton(copy("toss-confirm.unsupported.note"), LOCKED_PAY);
  await expect(toss.button(LOCKED_PAY)).toBeDisabled();
  await expect(payNote(toss)).toBeHidden();
});

test("오래된 토스 앱이면 결제 버튼이 업데이트 버튼으로 바뀜", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "오래된 토스 앱");
  await toss.toConfirm();
  await toss.expectNoticeByButton(copy("toss-confirm.update.note"), copy("toss-confirm.update.cta"));
  await expect(toss.button(LOCKED_PAY)).toHaveCount(0);
  await expect(payNote(toss)).toBeHidden();
});

test("가격을 못 받으면 버튼이 다시 불러오기로 바뀌고, 받으면 결제할 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "가격을 못 받음");
  await toss.reopen();
  await toss.toConfirm();
  await toss.expectNoticeByButton(copy("toss-confirm.price.failed.note"), copy("toss-confirm.price.retry.cta"));
  await expect(payNote(toss)).toBeHidden();
  await toss.choose("결제 결과", "성공");
  await toss.tap(copy("toss-confirm.price.retry.cta"));
  await expect(toss.button(PAY)).toBeEnabled();
  await expect(payNote(toss)).toBeVisible();
});

test("결제하려는데 연결이 끊기면 이유와 청약철회 안내, 결제 버튼이 함께 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.toConfirm();
  await toss.choose("server", "연결 끊김");
  await toss.pay();
  await toss.expectNoticeByButton(copy("toss-confirm.offline.note"), PAY);
  await expect(payNote(toss)).toBeInViewport({ ratio: 1 });
});

for (const [scenario, heading, canCheck] of [
  ["승인 대기", copy("toss-order.pending.head"), true],
  ["스토어 확인 실패", copy("toss-order.store.head"), false],
  ["모르는 오류", copy("toss-order.unknown.head"), true],
] as const) {
  test(`${scenario}: 결제 버튼 없이 상태를 알림`, async ({ page }) => {
    const toss = new TossApp(page);
    await toss.choose("결제 결과", scenario);
    await toss.toConfirm();
    await toss.pay();
    await expect(toss.heading(heading)).toBeVisible();
    await expect(toss.app.getByRole("button", { name: copy("toss-confirm.pay.cta", { price: "" }).trim() })).toHaveCount(0);
    await expect(toss.button(copy("toss-order.check.cta"))).toHaveCount(canCheck ? 1 : 0);
  });
}

test("모르는 오류 뒤 결제되지 않은 것이 확인되면 확인 화면으로 돌아가 알림", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "모르는 오류");
  await toss.toConfirm();
  await toss.pay();
  await toss.tap(copy("toss-order.check.cta"));
  await toss.expectNoticeByButton(copy("toss-confirm.not-paid.note"), PAY);
});

test("결제됐지만 지급되지 않아도 이어서 만듦", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "결제됐지만 지급 안 됨");
  await toss.buy();
});

for (const scenario of ["결제 뒤 지급 전에 꺼짐", "지급 뒤 리포트 전에 꺼짐"]) {
  test(`${scenario}: 다시 열면 넣은 사주로 다시 결제하지 않고 만듦`, async ({ page }) => {
    const toss = new TossApp(page);
    await toss.choose("결제 결과", scenario);
    await toss.toConfirm();
    await toss.pay();
    await expect(page.getByText("미니앱이 닫혔습니다.")).toBeVisible();
    await toss.reopen();
    await toss.tap(copy("toss-home.resume.cta"));
    await expect(toss.app.getByLabel(copy("toss-birth.name.label"))).toHaveValue("가람");
    await toss.tap(copy("toss-birth.next.cta"));
    await expect(toss.app.getByText(copy("toss-confirm.ticket.note"))).toBeVisible();
    await expect(toss.app.getByRole("button", { name: copy("toss-confirm.pay.cta", { price: "" }).trim() })).toHaveCount(0);
    await toss.tap(copy("toss-confirm.ticket.cta"));
    await expect(toss.heading(copy("toss-making.making.head", { name: "가람" }))).toBeVisible();
  });
}

test("결제 전에 닫으면 이어 줄 것 없이 처음부터", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.toConfirm();
  await toss.reopen();
  await expect(toss.button(copy("toss-home.resume.cta"))).toHaveCount(0);
  await toss.tap(copy("toss-home.start.cta"));
  await expect(toss.app.getByLabel(copy("toss-birth.name.label"))).toHaveValue("");
});

test("기기를 바꿔 넣은 사주가 없으면 다시 받고, 다시 결제하지 않고 만듦", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "지급 뒤 리포트 전에 꺼짐");
  await toss.toConfirm();
  await toss.pay();
  await expect(page.getByText("미니앱이 닫혔습니다.")).toBeVisible();
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key) ?? "{}") as object;
    localStorage.setItem(key, JSON.stringify({ ...state, stored: {} }));
  }, STATE_KEY);
  await toss.reopen();
  await toss.tap(copy("toss-home.resume.cta"));
  await expect(toss.app.getByLabel(copy("toss-birth.name.label"))).toHaveValue("");
  await toss.fillBirth();
  await toss.tap(copy("toss-birth.next.cta"));
  await toss.tap(copy("toss-confirm.ticket.cta"));
  await expect(toss.heading(copy("toss-making.making.head", { name: "가람" }))).toBeVisible();
});

test("결제는 됐고 지급되지 않은 화면: 결제 버튼 없이, 다시 확인하면 이어서 만듦", async ({ page }) => {
  const toss = new TossApp(page);
  // 지급되지 않은 주문을 남긴 뒤 그 화면을 엽니다. 이 화면까지 가는 판단은 단위 시험(purchase-flow)이 봅니다.
  await toss.choose("결제 결과", "결제 뒤 지급 전에 꺼짐");
  await toss.toConfirm();
  await toss.pay();
  await expect(page.getByText("미니앱이 닫혔습니다.")).toBeVisible();
  await toss.choose("server", "연결 끊김");
  await toss.reopen();
  await toss.app.locator("html").evaluate(() => { location.hash = "/order/not-granted"; });
  await expect(toss.heading(copy("toss-order.not-granted.head"))).toBeVisible();
  await expect(toss.app.getByRole("button", { name: LOCKED_PAY })).toHaveCount(0);
  await toss.choose("server", "리포트 완성");
  await toss.tap(copy("toss-order.check.cta"));
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
});

test("만드는 중에 닫아도 목록에서 이어 봄", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "오래 걸림");
  await toss.buy();
  await toss.reopen();
  await toss.app.getByRole("button").filter({ hasText: copy("toss-list.row.making.label") }).click();
  await expect(toss.heading(copy("toss-making.making.head", { name: "가람" }))).toBeVisible();
  await toss.choose("server", "리포트 완성");
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
});

test("만들지 못하면 다시 만들 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "리포트를 만들지 못함");
  await toss.buy();
  await expect(toss.heading(copy("toss-making.failed.head"))).toBeVisible({ timeout: 15_000 });
  await toss.choose("server", "리포트 완성");
  await toss.tap(copy("toss-making.retry.cta"));
  await expect(toss.heading(copy("toss-making.making.head", { name: "가람" }))).toBeVisible();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
});

test("다시 만들기가 또 실패하면 알림을 붙이고, 다시 누르면 지움", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "리포트를 만들지 못함");
  await toss.buy();
  const note = toss.app.getByText(copy("toss-making.retry-failed.note"));
  await expect(toss.heading(copy("toss-making.failed.head"))).toBeVisible({ timeout: 15_000 });
  await expect(note).toBeHidden();
  await toss.tap(copy("toss-making.retry.cta"));
  await expect(note).toBeVisible({ timeout: 15_000 });
  await toss.tap(copy("toss-making.retry.cta"));
  await expect(note).toBeHidden();
});

test("다시 만들기에 server가 오류로 답해도 알림을 붙이고, 이어지면 만듦", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "리포트를 만들지 못함");
  await toss.buy();
  await expect(toss.heading(copy("toss-making.failed.head"))).toBeVisible({ timeout: 15_000 });
  await toss.choose("server", "server 오류");
  await toss.tap(copy("toss-making.retry.cta"));
  await toss.expectNoticeByButton(copy("toss-making.retry-failed.note"), copy("toss-making.retry.cta"));
  await toss.choose("server", "리포트 완성");
  await toss.tap(copy("toss-making.retry.cta"));
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
});

test("만드는 중에 연결이 끊기면 알리고, 이어지면 사라짐", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "오래 걸림");
  await toss.buy();
  await toss.choose("server", "연결 끊김");
  const note = toss.app.getByText(copy("toss-making.offline.note"));
  await expect(note).toBeVisible({ timeout: 10_000 });
  await toss.choose("server", "오래 걸림");
  await expect(note).toBeHidden({ timeout: 15_000 });
});

test("만드는 중에 server가 오류로 답하면 인터넷이 끊겼다고 하지 않음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "오래 걸림");
  await toss.buy();
  await toss.choose("server", "server 오류");
  await expect(toss.app.getByText(copy("toss-making.slow.body"))).toBeVisible({ timeout: 10_000 });
  await expect(toss.app.getByText(copy("toss-making.offline.note"))).toBeHidden();
});

test("지우면 목록에서 사라지고, 닫기를 누르면 그대로임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.buy();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
  await toss.back();
  await toss.tap(copy("toss-home.reports.all.cta"));
  await toss.tap(copy("toss-list.row.delete.cta"));
  const dialog = toss.app.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: copy("toss-delete.close.cta") })).toBeFocused();
  await dialog.getByRole("button", { name: copy("toss-delete.close.cta") }).click();
  await expect(dialog).toBeHidden();
  await toss.tap(copy("toss-list.row.delete.cta"));
  await dialog.getByRole("button", { name: copy("toss-delete.confirm.cta") }).click();
  await expect(toss.app.getByText(copy("toss-delete.deleted.toast"))).toBeVisible();
  await expect(toss.app.getByText(copy("toss-list.empty.body"))).toBeVisible();
});
