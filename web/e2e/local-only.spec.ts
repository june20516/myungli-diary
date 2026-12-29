// 시험용 Chrome이 바깥 주소로 나가지 못하는지(playwright.config.ts의 LOCAL_ONLY).
import { expect, test } from "@playwright/test";

const OUTSIDE = "https://myungli-diary.app/";

// 바깥 주소를 page.goto로 열지 않습니다. 페이지를 열지 못하면 Chrome이 인터넷 연결을 진단하려고 DNS 서버에 직접 묻습니다.
// 빈 페이지(about:blank)에서 요청합니다. CI는 바뀐 사이트만 빌드하므로 있는지 모르는 페이지에 기대지 않습니다.
test("빈 페이지에서 바깥 주소를 찾지 못함", async ({ page }) => {
  const failed = page.waitForEvent("requestfailed", (request) => request.url() === OUTSIDE);
  await page.evaluate((url) => fetch(url, { mode: "no-cors" }).catch(() => undefined), OUTSIDE);
  // CORS처럼 다른 까닭으로 거절된 것과 구분합니다.
  expect((await failed).failure()?.errorText).toBe("net::ERR_NAME_NOT_RESOLVED");
});
