import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import { SITE_SETTINGS, createSiteConfig } from "../site/src/config/site.ts";
import { APP_STORE_COUNTRY, localizedAppStoreUrl } from "../site/src/config/app-store.ts";
import type { Lang } from "../site/src/config/lang.ts";
import { settingsJson } from "../site/src/get/target.ts";
import { loadCopy } from "../site/src/copy/load.ts";
import { expectFirstScreenFontsPreloaded, expectNoShiftWhenFontsArrive } from "./fonts.ts";
import { BASE_URL } from "./playwright.config.ts";

const LANGS = ["ko", "en", "ja"] as const;

test.describe("언어 고르기(/)", () => {
  for (const [locale, expected] of [
    ["fr-FR", "en"],
    ["zh-TW", "en"],
    ["ja-JP", "ja"],
    ["ko-KR", "ko"],
  ] as const) {
    test(`${locale} → /${expected}/`, async ({ browser }) => {
      const context = await browser.newContext({ locale });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(`${BASE_URL}/${expected}/`);
      await context.close();
    });
  }

  test("JS 없이도 세 언어 링크, hreflang, 기본 OG", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(`${BASE_URL}/`);
    for (const lang of LANGS) await expect(page.locator(`main a[href="/${lang}/"]`)).toBeVisible();
    await expect(page.locator("link[rel=alternate][hreflang]")).toHaveCount(4);
    await expect(page.locator("meta[property='og:image']")).toHaveAttribute("content", `${BASE_URL}/en/og.png`);
    await context.close();
  });
});

for (const lang of LANGS) {
  test(`/${lang}/ og:image는 그 언어의 절대 주소이고 이미지가 열림`, async ({ page, request }) => {
    await page.goto(`/${lang}/`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const ogImage = `${BASE_URL}/${lang}/og.png`;
    await expect(page.locator("meta[property='og:image']")).toHaveAttribute("content", ogImage);
    const response = await request.get(ogImage);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  });
}

test("파비콘과 홈 화면 아이콘 링크가 열리고, 아이콘 요청에 404가 없음", async ({ page, request }) => {
  const missing: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  await page.goto("/ko/");
  for (const [selector, contentType] of [
    ['link[rel="icon"][href="/favicon.ico"]', "image/"],
    ['link[rel="icon"][type="image/png"]', "image/png"],
    ['link[rel="apple-touch-icon"]', "image/png"],
  ] as const) {
    const href = await page.locator(selector).getAttribute("href");
    expect(href, selector).not.toBeNull();
    const response = await request.get(href ?? "");
    expect(response.status(), href ?? "").toBe(200);
    expect(response.headers()["content-type"]).toContain(contentType);
  }
  expect(missing).toEqual([]);
});

test("/app-ads.txt는 리다이렉트 없이 text/plain 200", async ({ request }) => {
  const response = await request.get("/app-ads.txt", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
  expect((await response.text()).trim()).toBe(createSiteConfig({}).appAdsTxt);
});

test("언어 바꾸기로 /ko/에서 /ja/로", async ({ page }) => {
  await page.goto("/ko/");
  await page.locator('footer nav a[hreflang="ja"]').click();
  await expect(page).toHaveURL(`${BASE_URL}/ja/`);
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.locator('footer nav a[aria-current="page"]')).toHaveAttribute("hreflang", "ja");
});

// 출시 뒤(release: live, #1571). 출시 전 알약과 주소 숨김은 단위 테스트(store-slot, check-dist)가 soon 설정으로 봅니다.
for (const lang of ["ko", "en", "ja"] as const) {
  test(`출시 뒤 ${lang}: 두 스토어 배지와 상표 고지 줄, 곧 출시 알약 없음`, async ({ page }) => {
    const { stores } = createSiteConfig({});
    await page.goto(`/${lang}/`);
    await expect(page.locator(".store .soon")).toHaveCount(0);
    const badges = page.locator("a.badge");
    await expect(badges).toHaveCount(2);
    expect(await badges.evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual([localizedAppStoreUrl(stores.apple, lang), stores.google]);
    for (const badge of await badges.all()) await expect(badge.locator("img")).toBeVisible();
    const trademark = page.locator("[data-trademark]");
    await expect(trademark).toHaveCount(1);
    await expect(trademark).toHaveText(loadCopy(lang).text("web-landing.footer.trademark"));
  });
}

test("법적 문서와 지원 링크는 같은 언어 페이지", async ({ page }) => {
  await page.goto("/ja/");
  const links = page.locator("footer .legal a");
  expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")))).toEqual(["/ja/legal/terms/", "/ja/legal/privacy/", "/ja/support/"]);
});

// design 명세 V137 "확인한 값": 두 폭에서 가로 넘침 없음, 그 언어의 화면 사진 세 장, 웹 글꼴
const SCENES = ["evidence", "today", "calendar"] as const;
const UI_FONT = { ko: "Pretendard", en: "Pretendard", ja: "Pretendard JP" } as const;

for (const lang of LANGS) {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 820 },
  ]) {
    test(`/${lang}/ ${viewport.width}폭: 가로 넘침 없음, 사진 세 장, 웹 글꼴`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(`/${lang}/`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

      const shots = page.locator("img[data-scene]");
      await expect(shots).toHaveCount(SCENES.length);
      for (const [index, scene] of SCENES.entries()) {
        const shot = shots.nth(index);
        await expect(shot).toHaveAttribute("data-scene", scene);
        await expect(shot).toHaveAttribute("src", new RegExp(`/${lang}-${scene}\\.[\\w-]+\\.webp$`));
        await expect(shot).not.toHaveAttribute("alt", "");
      }
      await expect(shots.nth(1)).toBeInViewport();

      const fonts = await page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replace(/"/g, ""));
      });
      expect(fonts).toContain(UI_FONT[lang]);
    });
  }
}

test("다크에서 ko 워드마크는 다크 파일", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto("/ko/");
  const source = await page.locator(".name picture img").evaluate((image: HTMLImageElement) => image.currentSrc);
  expect(source).toMatch(/wordmark-dark\.[\w-]+\.svg$/);
  await context.close();
});

test("en, ja는 워드마크 대신 앱 이름 글자", async ({ page }) => {
  await page.goto("/ja/");
  await expect(page.locator(".name picture")).toHaveCount(0);
  await expect(page.locator(".name .text")).not.toBeEmpty();
});

test("글꼴 파일은 woff2이고 immutable", async ({ page, request }) => {
  await page.goto("/ko/");
  const css = await page.evaluate(() => [...document.querySelectorAll("head style")].map((style) => style.textContent).join("\n"));
  const fontPath = /@font-face\{[^}]*url\("([^"]+\.woff2)"\)/.exec(css)?.[1];
  expect(fontPath).toBeDefined();
  const response = await request.get(fontPath ?? "");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
});

test.describe("첫 화면 글꼴(#1576)", () => {
  for (const lang of LANGS) {
    test(`/${lang}/ 412px 첫 화면 글자의 웹 글꼴을 모두, 그것만 preload`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
      await expectFirstScreenFontsPreloaded(await context.newPage(), `/${lang}/`, true);
      await context.close();
    });

    test(`/${lang}/ 1280px 첫 화면 글자의 웹 글꼴도 모두 preload`, async ({ page }) => {
      await expectFirstScreenFontsPreloaded(page, `/${lang}/`, false);
    });
  }

  test("글꼴이 늦게 와도 한 줄 소개, 소개, 스토어 줄이 움직이지 않음(대체 글꼴 크기 보정)", async ({ page }) => {
    await expectNoShiftWhenFontsArrive(page, "/ko/", "h1.tagline", ["p.body", ".store"]);
  });

  test("412px에서도 움직이지 않음", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
    await expectNoShiftWhenFontsArrive(await context.newPage(), "/ko/", "h1.tagline", ["p.body", ".store"]);
    await context.close();
  });
});

test.describe("캐시 헤더", () => {
  for (const path of ["/", "/ko/", "/ja/"]) {
    test(`${path} HTML은 no-cache`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(200);
      expect(response.headers()["cache-control"]).toBe("no-cache");
    });
  }

  test("/_astro/ 파일은 immutable", async ({ page, request }) => {
    await page.goto("/en/");
    const stylesheet = await page.locator('link[rel="stylesheet"][href^="/_astro/"]').first().getAttribute("href");
    expect(stylesheet).not.toBeNull();
    const response = await request.get(stylesheet ?? "");
    expect(response.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
  });
});

test.describe("없는 주소(404)", () => {
  for (const [locale, lang] of [
    ["ko-KR", "ko"],
    ["ja-JP", "ja"],
    ["en-US", "en"],
    ["fr-FR", "en"],
  ] as const) {
    test(`${locale}: 404 상태, ${lang} 원고, 첫 화면 링크`, async ({ browser }) => {
      const copy = loadCopy(lang);
      const context = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      const response = await page.goto("/ko/nope/");
      expect(response?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page).toHaveTitle(copy.text("web-not-found.meta.title"));
      await expect(page.locator("h1")).toHaveText(copy.text("web-not-found.page.title"));
      await expect(page.locator("main p")).toHaveText(copy.text("web-not-found.page.body"));
      await expect(page.locator("main a")).toHaveCount(1);
      await expect(page.locator("link[rel=canonical]")).toHaveCount(0);
      await expect(page.locator("meta[property='og:url']")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.getByRole("link", { name: copy.text("web-not-found.page.home") }).click();
      await expect(page).toHaveURL(`${BASE_URL}/${lang}/`);
      await context.close();
    });
  }
});

test("prod가 아닌 origin은 검색 색인을 막음", async ({ page, request }) => {
  expect((await (await request.get("/robots.txt")).text()).trim()).toBe("User-agent: *\nDisallow: /");
  await page.goto("/en/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

// 앱 받기 한 주소(D150, #1545). 지금 설정은 출시 뒤(release: live)라 기기별 스토어로 갑니다. 스토어 이동은 가로채 주소만 확인합니다(밖으로 나가지 않음).
// 출시 전 동작은 /get/ 응답의 설정 JSON을 soon 설정으로 바꿔 넣고 봅니다.
test.describe("앱 받기 /get", () => {
  const CAMPAIGN = "new-year-hobby";
  const { stores, appStoreProviderToken } = SITE_SETTINGS;
  /** 국가별 App Store 캠페인 주소(#1752). 기기 문맥은 en-US라 기본은 us입니다. */
  const appStore = (lang: Lang) => `${localizedAppStoreUrl(stores.apple, lang)}?pt=${appStoreProviderToken}&ct=${CAMPAIGN}&mt=8`;
  const APP_STORE = appStore("en");
  const PLAY = `${stores.google}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb%26utm_campaign%3D${CAMPAIGN}`;
  const LANDING = `${BASE_URL}/en/`;
  const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
  /** 이름, UA, 터치 점 수(navigator.maxTouchPoints), 출시 뒤 갈 곳. */
  const DEVICES = [
    ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", 5, APP_STORE],
    ["iPadOS(Macintosh UA와 터치)", MAC_UA, 5, APP_STORE],
    ["Android", "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36", 5, PLAY],
    ["Mac(터치 없음)", MAC_UA, 0, LANDING],
    ["Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", 0, LANDING],
  ] as const;

  async function deviceContext(browser: Browser, userAgent: string, maxTouchPoints: number, locale = "en-US"): Promise<BrowserContext> {
    const context = await browser.newContext({ userAgent, hasTouch: maxTouchPoints > 0, locale });
    // Chromium 터치 에뮬레이션의 터치 점 수는 1이라 기기 값으로 덮습니다(iPadOS 판별이 이 값을 봄).
    await context.addInitScript((points: number) => {
      Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => points });
    }, maxTouchPoints);
    return context;
  }

  /** 밖으로 나가는 요청. 스토어 페이지는 가로채 빈 페이지로 답합니다. */
  async function recordOutside(context: BrowserContext): Promise<string[]> {
    const outside: string[] = [];
    await context.route(
      (url) => url.origin !== BASE_URL,
      (route) => {
        outside.push(route.request().url());
        return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html></html>" });
      },
    );
    return outside;
  }

  for (const [name, userAgent, maxTouchPoints, expected] of DEVICES) {
    test(`출시 뒤 ${name} → ${expected === LANDING ? "랜딩" : new URL(expected).host}`, async ({ browser }) => {
      const context = await deviceContext(browser, userAgent, maxTouchPoints);
      const outside = await recordOutside(context);
      const page = await context.newPage();
      await page.goto(`/get?c=${CAMPAIGN}`);
      await expect(page).toHaveURL(expected);
      expect(outside).toEqual(expected === LANDING ? [] : [expected]);
      expect(await context.cookies()).toEqual([]);
      await context.close();
    });
  }

  // App Store 국가(#1752): 쿼리 lang이 먼저, 없거나 모르는 값이면 브라우저 언어, 그것도 모르면 en(us).
  const [, IPHONE_UA, IPHONE_TOUCH] = DEVICES[0];
  const LANG_CASES = [
    ["&lang=ko", "en-US", "ko"],
    ["&lang=ja", "en-US", "ja"],
    ["&lang=en", "ko-KR", "en"],
    ["", "ja-JP", "ja"],
    ["&lang=xx", "ko-KR", "ko"],
    ["&lang=xx", "de-DE", "en"],
  ] as const;
  for (const [query, locale, lang] of LANG_CASES) {
    test(`출시 뒤 iPhone, 쿼리 "${query}", 브라우저 ${locale} → App Store /${APP_STORE_COUNTRY[lang]}/`, async ({ browser }) => {
      const context = await deviceContext(browser, IPHONE_UA, IPHONE_TOUCH, locale);
      const outside = await recordOutside(context);
      const page = await context.newPage();
      await page.goto(`/get?c=${CAMPAIGN}${query}`);
      await expect(page).toHaveURL(appStore(lang));
      expect(outside).toEqual([appStore(lang)]);
      await context.close();
    });
  }

  for (const [name, userAgent, maxTouchPoints] of DEVICES) {
    test(`출시 전(설정 JSON을 soon으로 바꿈)에는 모든 기기가 랜딩: ${name}, 외부 요청 없음`, async ({ browser }) => {
      const context = await deviceContext(browser, userAgent, maxTouchPoints);
      const outside = await recordOutside(context);
      const liveJson = settingsJson(SITE_SETTINGS);
      await context.route(
        (url) => url.origin === BASE_URL && url.pathname === "/get/",
        async (route) => {
          const response = await route.fetch();
          const html = await response.text();
          expect(html).toContain(liveJson);
          await route.fulfill({ response, body: html.replace(liveJson, settingsJson({ ...SITE_SETTINGS, release: "soon" })) });
        },
      );
      const page = await context.newPage();
      await page.goto(`/get/?c=${CAMPAIGN}`);
      await expect(page).toHaveURL(LANDING);
      expect(outside).toEqual([]);
      await context.close();
    });
  }

  test("스크립트가 꺼져 있으면 meta refresh로 랜딩", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/get/?c=new-year-hobby");
    await expect(page).toHaveURL(`${BASE_URL}/`);
    await expect(page.locator("main a[href='/en/']")).toBeVisible();
    await context.close();
  });

  test("빗금 없는 /get은 쿼리를 지닌 채 /get/로", async ({ request }) => {
    const response = await request.get("/get?c=new-year-hobby", { maxRedirects: 0 });
    expect([301, 302]).toContain(response.status());
    expect(response.headers()["location"]).toMatch(/\/get\/\?c=new-year-hobby$/);
  });

  test("noindex이고 보이는 글이 없으며 HTML은 no-cache", async ({ request }) => {
    const response = await request.get("/get/", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-cache");
    const html = await response.text();
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain("<title>");
  });
});
