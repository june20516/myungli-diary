// 토스판: 결제 뒤 상태, 만드는 중, 목록. spec 5절의 "이어 주기"와 "오류" 표를 따라갑니다.
import { expect, test } from "@playwright/test";
import { TossApp } from "./toss-app.ts";

test.beforeEach(async ({ page }) => { await new TossApp(page).open(); });

test("결제하면 리포트가 만들어지고, 리포트에서 뒤로 가면 첫 화면", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.buy();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
  await toss.back();
  await expect(toss.heading("태어난 날로 읽는 2027년의 366일")).toBeVisible();
  await expect(toss.app.getByRole("button", { name: /가람의 2027년.*읽기/ })).toBeVisible();
});

test("취소하면 확인 화면에 그대로 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "사용자가 취소");
  await toss.toConfirm();
  await toss.pay();
  await expect(toss.button("가격 표시 결제하기")).toBeEnabled();
});

test("살 수 없는 기기나 계정이면 이유를 말하고 버튼을 잠금", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "살 수 없는 기기나 계정");
  await toss.toConfirm();
  await toss.pay();
  await expect(toss.app.getByText("이 기기나 계정에서는 살 수 없어요.")).toBeVisible();
  await expect(toss.button("결제하기")).toBeDisabled();
});

test("오래된 토스 앱이면 업데이트를 안내하고 버튼을 잠금", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "오래된 토스 앱");
  await toss.toConfirm();
  await expect(toss.button("토스 앱 업데이트")).toBeVisible();
  await expect(toss.button("결제하기")).toBeDisabled();
});

for (const [scenario, heading, canCheck] of [
  ["승인 대기", "결제 승인을 기다리고 있어요", true],
  ["스토어 확인 실패", "스토어가 결제를 확인하지 못했어요", false],
  ["모르는 오류", "결제가 끝났는지 아직 몰라요", true],
] as const) {
  test(`${scenario}: 결제 버튼 없이 상태를 알림`, async ({ page }) => {
    const toss = new TossApp(page);
    await toss.choose("결제 결과", scenario);
    await toss.toConfirm();
    await toss.pay();
    await expect(toss.heading(heading)).toBeVisible();
    await expect(toss.app.getByRole("button", { name: /결제하기/ })).toHaveCount(0);
    await expect(toss.button("다시 확인하기")).toHaveCount(canCheck ? 1 : 0);
  });
}

test("모르는 오류 뒤 결제되지 않은 것이 확인되면 확인 화면으로 돌아가 알림", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("결제 결과", "모르는 오류");
  await toss.toConfirm();
  await toss.pay();
  await toss.tap("다시 확인하기");
  await expect(toss.app.getByText("결제되지 않았어요. 다시 결제할 수 있어요.")).toBeVisible();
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
    await toss.tap("이어서 만들기");
    await expect(toss.app.getByLabel("부를 이름")).toHaveValue("가람");
    await toss.tap("다음");
    await expect(toss.app.getByText("이미 결제했어요. 돈을 다시 내지 않아요.")).toBeVisible();
    await expect(toss.app.getByRole("button", { name: /결제하기/ })).toHaveCount(0);
    await toss.tap("리포트 만들기");
    await expect(toss.heading("가람의 2027년을 만들고 있어요")).toBeVisible();
  });
}

test("만들지 못하면 다시 만들 수 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "리포트를 만들지 못함");
  await toss.buy();
  await expect(toss.heading("리포트를 만들지 못했어요")).toBeVisible({ timeout: 15_000 });
  await toss.choose("server", "리포트 완성");
  await toss.tap("다시 만들기");
  await expect(toss.heading("가람의 2027년을 만들고 있어요")).toBeVisible();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
});

test("만드는 중에 연결이 끊기면 알리고, 이어지면 사라짐", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "오래 걸림");
  await toss.buy();
  await toss.choose("server", "연결 끊김");
  const note = toss.app.getByText("인터넷이 끊겼어요.");
  await expect(note).toBeVisible({ timeout: 10_000 });
  await toss.choose("server", "오래 걸림");
  await expect(note).toBeHidden({ timeout: 15_000 });
});

test("만드는 중에 server가 오류로 답하면 인터넷이 끊겼다고 하지 않음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.choose("server", "오래 걸림");
  await toss.buy();
  await toss.choose("server", "server 오류");
  await expect(toss.app.getByText("평소보다 오래 걸려요.")).toBeVisible({ timeout: 10_000 });
  await expect(toss.app.getByText("인터넷이 끊겼어요.")).toBeHidden();
});

test("지우면 목록에서 사라지고, 닫기를 누르면 그대로임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.buy();
  await expect(toss.reportTitle()).toBeVisible({ timeout: 15_000 });
  await toss.back();
  await toss.tap("모두 보기");
  await toss.tap("지우기");
  const dialog = toss.app.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: "닫기" })).toBeFocused();
  await dialog.getByRole("button", { name: "닫기" }).click();
  await expect(dialog).toBeHidden();
  await toss.tap("지우기");
  await dialog.getByRole("button", { name: "지우기" }).click();
  await expect(toss.app.getByText("리포트를 지웠어요")).toBeVisible();
  await expect(toss.app.getByText("아직 산 리포트가 없어요.")).toBeVisible();
});
