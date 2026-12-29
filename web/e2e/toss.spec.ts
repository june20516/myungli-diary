// 토스판 시험 주소(social 사이트의 /toss/). 토스 앱의 틀과 시험 도구를 봅니다.
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("/toss/"); });

test("검색에 걸리지 않고, 앱이 높이 54의 바 아래에서 시작함", async ({ page }) => {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.frameLocator("#app").locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.frameLocator("#app").getByRole("main")).toBeAttached();
  expect((await page.locator("#app").boundingBox())?.y).toBe(54);
});

test("고른 결제 결과가 앱에 전해지고 다시 열어도 남음", async ({ page }) => {
  const main = page.frameLocator("#app").getByRole("main");
  await expect(main).toHaveAttribute("data-can-purchase", "true");
  await page.getByText("시험 도구").click();
  await page.getByLabel("결제 결과").selectOption("old-app");
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.getByRole("button", { name: "다시 열기" }).click();
  await expect(main).toHaveAttribute("data-can-purchase", "false");
  await page.getByRole("button", { name: "처음 상태로 지우기" }).click();
  await expect(main).toHaveAttribute("data-can-purchase", "true");
});

test("첫 화면에서 뒤로 가면 미니앱이 닫힘", async ({ page }) => {
  await expect(page.frameLocator("#app").getByRole("main")).toBeAttached();
  await page.getByRole("button", { name: "뒤로 가기" }).click();
  await expect(page.getByText("미니앱이 닫혔습니다.")).toBeVisible();
});
