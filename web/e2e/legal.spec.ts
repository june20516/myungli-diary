// 약관, 처리방침, 지원 페이지(#1871, D162).
import { expect, test } from "@playwright/test";
import { LANGS } from "../site/src/config/lang.ts";
import { LEGAL_ENTRY_PATH, LEGAL_PAGES, SUPPORT_MAIL, legalPagePath } from "../site/src/config/legal.ts";
import { loadSupportCopy } from "../site/src/copy/support.ts";
import { BASE_URL } from "./playwright.config.ts";

for (const lang of LANGS) {
  for (const page of LEGAL_PAGES) {
    const path = legalPagePath(lang, page);

    test(`${path}: 스크립트 없이 읽히고 가로로 넘치지 않음`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const tab = await context.newPage();
      const outside: string[] = [];
      tab.on("request", (request) => {
        if (!request.url().startsWith(BASE_URL)) outside.push(request.url());
      });
      for (const width of [1280, 700, 390, 320]) {
        await tab.setViewportSize({ width, height: 844 });
        const response = await tab.goto(path);
        expect(response?.status()).toBe(200);
        const content = await tab.locator("html").evaluate((html) => html.scrollWidth);
        expect(content, `${width}폭`).toBeLessThanOrEqual(width);
      }
      await expect(tab.locator("html")).toHaveAttribute("lang", lang);
      await expect(tab.locator("main h1")).toBeVisible();
      await expect(tab.locator("body")).not.toContainText("{{");
      await expect(tab.locator('.foot nav a[aria-current="page"]')).toHaveText(loadSupportCopy(lang)[page]);
      await expect(tab.locator('.foot p a[aria-current="true"]')).toHaveAttribute("hreflang", lang);
      expect(outside).toEqual([]);
      await context.close();
    });
  }
}

test("언어 페이지는 server 페이지와 같은 보안 헤더", async ({ request }) => {
  for (const path of ["/ko/legal/terms/", "/ja/support/"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toBe("default-src 'none'; style-src 'unsafe-inline'; img-src 'self'");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["cache-control"], path).toBe("no-cache");
  }
  expect((await request.get("/ko/")).headers()["content-security-policy"]).toBeUndefined();
});

test("CSP가 스타일을 막지 않음, 좁은 폭에서 5열 표는 머리 글자를 단 카드", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const label = page.locator("table:has(th:nth-child(5)) td:nth-child(2)").first();
  const labelContent = () => label.evaluate((cell) => getComputedStyle(cell, "::before").content);

  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/ko/legal/privacy/");
  await expect(page.locator("table:has(th:nth-child(5)) thead")).toBeVisible();
  expect(await labelContent()).toBe("none");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("table:has(th:nth-child(5)) thead")).toBeHidden();
  expect(await labelContent()).toBe(`"${(await label.getAttribute("data-label")) ?? ""}"`);
  expect(errors).toEqual([]);
});

test("처리방침: 웹 사이트 방문자 바로 가기와 이전 판 링크", async ({ page }) => {
  for (const lang of LANGS) {
    await page.goto(legalPagePath(lang, "privacy"));
    await page.locator('blockquote a[href="#web-visitors"]').click();
    await expect(page.locator("h3#web-visitors")).toBeInViewport();
    await expect(page.locator(`main a[href*="/docs/legal/${lang}/privacy.md"]`)).not.toHaveCount(0);
  }
});

test("지원 페이지: 메일 링크와 같은 언어의 문서 링크", async ({ page }) => {
  await page.goto("/ja/support/");
  await expect(page.locator(`main a[href="mailto:${SUPPORT_MAIL}"]`)).toHaveText(SUPPORT_MAIL);
  await page.locator("main li a").last().click();
  await expect(page).toHaveURL(`${BASE_URL}/ja/legal/terms/`);
  await page.locator('.foot p a[hreflang="ko"]').click();
  await expect(page).toHaveURL(`${BASE_URL}/ko/legal/terms/`);
  await page.locator(".band a").click();
  await expect(page).toHaveURL(`${BASE_URL}/ko/`);
});

test.describe("언어 없는 주소", () => {
  for (const page of LEGAL_PAGES) {
    // 앱과 스토어가 쓰는 끝 빗금 없는 주소입니다.
    const entry = LEGAL_ENTRY_PATH[page].replace(/\/$/, "");
    for (const [name, locale, search, lang] of [
      ["?lang=ko", "en-US", "?lang=ko", "ko"],
      ["?lang=en", "ko-KR", "?lang=en", "en"],
      ["?lang=ja", "ko-KR", "?lang=ja", "ja"],
      ["값 없음, 브라우저 ja", "ja-JP", "", "ja"],
      ["모르는 값, 브라우저 ko", "ko-KR", "?lang=fr", "ko"],
      ["모르는 값, 모르는 브라우저", "fr-FR", "?lang=fr", "en"],
    ] as const) {
      test(`${entry} ${name}`, async ({ browser }) => {
        const context = await browser.newContext({ locale });
        const tab = await context.newPage();
        await tab.goto(`${entry}${search}#web-visitors`);
        await expect(tab).toHaveURL(`${BASE_URL}${legalPagePath(lang, page)}#web-visitors`);
        await context.close();
      });
    }

    test(`${entry} 스크립트가 꺼져 있으면 세 언어 링크`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const tab = await context.newPage();
      await tab.goto(entry);
      const links = tab.locator("main a");
      await expect(links).toHaveCount(LANGS.length);
      for (const link of await links.all()) await expect(link).toBeVisible();
      expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")))).toEqual(LANGS.map((lang) => legalPagePath(lang, page)));
      await context.close();
    });
  }
});
