// 토스판: 첫 화면, 입력, 구매 전 확인.
import { expect, test } from "@playwright/test";
import { TossApp } from "./toss-app.ts";

test("첫 화면은 server가 답하지 않아도 그려지고, 예시 사람을 바꾸면 무늬가 바뀜", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.choose("server", "연결 끊김");
  await toss.reopen();
  await expect(toss.app.getByText("내 리포트를 불러오지 못했어요.")).toBeVisible();
  await expect(toss.app.getByText("가격 표시")).toBeVisible();

  const fills = () => toss.app.locator(".cover circle").evaluateAll((dots) => dots.map((dot) => dot.getAttribute("fill")).join());
  const first = await fills();
  await toss.app.getByRole("group", { name: "다른 사람의 예시" }).getByRole("button").nth(1).click();
  expect(await fills()).not.toBe(first);
  await expect(toss.app.locator(".cover circle")).toHaveCount(366);
});

test("빈 채로 다음을 누르면 칸마다 이유가 붙고 첫 칸으로 초점이 감", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap("새로 보기");
  await toss.tap("다음");
  const name = toss.app.getByLabel("부를 이름");
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(/부를 이름을 넣어 주세요/);
  await expect(toss.app.getByRole("textbox", { name: "생년월일" })).toHaveAccessibleDescription(/숫자 여덟 자리/);
  await expect(toss.app.getByLabel("태어난 시간")).toHaveAccessibleDescription(/네 자리/);
  await expect(toss.app.getByText("성별을 골라 주세요.")).toBeVisible();
});

test("만 14세가 되지 않은 사람은 결제 전에 막음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap("새로 보기");
  await toss.fillBirth();
  await toss.app.getByRole("textbox", { name: "생년월일" }).fill("20240515");
  await toss.tap("다음");
  await expect(toss.app.getByText("만 14세가 되지 않은 사람의 리포트는 만들 수 없어요.")).toBeVisible();
});

test("server가 답하지 않으면 입력에 머물고, 다시 누르면 이어짐", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap("새로 보기");
  await toss.fillBirth();
  await toss.choose("server", "연결 끊김");
  await toss.tap("다음");
  await expect(toss.app.getByText("넣은 정보를 확인하지 못했어요. 다시 눌러 주세요.")).toBeVisible();
  await toss.choose("server", "리포트 완성");
  await toss.tap("다음");
  await expect(toss.heading("가람의 리포트가 맞나요?")).toBeVisible();
});

test("음력, 윤달, 시간 모름, 한국 밖 도시가 확인 화면에 그대로 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.tap("새로 보기");
  await toss.fillBirth();
  await toss.app.getByRole("radio", { name: "음력" }).check();
  await toss.app.getByRole("checkbox", { name: "윤달이에요" }).check();
  await toss.app.getByRole("checkbox", { name: "시간을 몰라요" }).check();
  await toss.tap("한국 밖에서 태어났어요");
  await toss.app.getByLabel("도시 이름").fill("뉴");
  await toss.app.getByRole("button", { name: /뉴욕/ }).click();
  await expect(toss.app.getByText("미국 뉴욕", { exact: true })).toBeVisible();
  await toss.tap("다음");
  await expect(toss.app.getByText("음력 1990년 윤5월 15일, 시간을 몰라요")).toBeVisible();
  await expect(toss.app.getByText("미국 뉴욕", { exact: true })).toBeVisible();
});

test("확인 화면: 보관 기한과 환불이 결제 버튼보다 위이고, 기기에 맞는 환불 안내 하나만 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toConfirm();
  const pay = toss.button("가격 표시 결제하기");
  await expect(pay).toBeEnabled();
  const text = await toss.app.locator("body").innerText();
  const order = ["2029년 2월 4일까지 보관해요", "청약철회가 제한될 수 있어요. 내용에", "결제 뒤에는 청약철회가", "가격 표시 결제하기"].map((part) => text.indexOf(part));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await expect(toss.app.getByText("환불은 토스 앱의 구매내역에서 신청해요.")).toBeVisible();
  await expect(toss.app.getByText("환불은 Apple에 신청해요.")).toHaveCount(0);
  await expect(toss.app.getByRole("link", { name: "support@myungli-diary.app" })).toHaveAttribute("href", "mailto:support@myungli-diary.app");
});

test("같은 사주의 리포트가 있으면 이미 산 것을 먼저 보임", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.buy();
  await toss.reopen();
  await toss.tap("새로 보기");
  await toss.fillBirth("다른이름");
  await toss.tap("다음");
  await expect(toss.heading("같은 사주로 산 가람의 리포트가 있어요")).toBeVisible();
  await toss.tap("그래도 새로 사기");
  await expect(toss.heading("다른이름의 리포트가 맞나요?")).toBeVisible();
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
      await toss.tap("새로 보기");
      await toss.tap("다음");
      await toss.expectNoOverflow();
      await toss.fillBirth("가나다라마바사아자차");
      await toss.tap("다음");
      await expect(toss.heading("가나다라마바사아자차의 리포트가 맞나요?")).toBeVisible();
      await toss.expectNoOverflow();
      await toss.pay();
      await toss.tap("내 리포트로 가기");
      await expect(toss.app.getByText("만드는 중")).toBeVisible();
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
