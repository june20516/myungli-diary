// 시험용 Chrome이 바깥 주소로 나가지 못하는지(playwright.config.ts의 LOCAL_ONLY).
import { expect, test } from "@playwright/test";

test("로컬 주소만 열리고 바깥 주소는 찾지 못함", async ({ page, baseURL }) => {
  expect((await page.goto(baseURL ?? ""))?.status()).toBeLessThan(500);
  await expect(page.goto("https://myungli-diary.app/")).rejects.toThrow("ERR_NAME_NOT_RESOLVED");
});
