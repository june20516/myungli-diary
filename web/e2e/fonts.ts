// 첫 화면 글꼴(#1576): preload가 첫 화면 글자의 웹 글꼴을 모두 덮는지, 웹 글꼴이 늦게 와도 대체 글꼴 크기 보정으로 위치가 그대로인지 봅니다.
import { expect, type Page } from "@playwright/test";

/** 대체 글꼴이 기대는 시스템 글꼴(site-kit fonts/fallback.ts의 ko). CI Linux는 fonts-noto-cjk를 깝니다(web.yml). */
const KO_FALLBACK_SYSTEM_FONTS = ["Apple SD Gothic Neo", "Noto Sans CJK KR"];
/** 대체 글꼴로 그린 뒤 기다리는 시간: font-display fallback의 기다림(100ms)보다 길고 바꿈 시한(3초)보다 짧게. */
const FALLBACK_SETTLE_MS = 600;
/** 글꼴이 바뀌어도 허용하는 위치 차이(px). 평균 글자 폭으로 맞추므로 줄 바꿈이 같으면 소수점 차이만 남습니다. */
const SHIFT_TOLERANCE_PX = 1;

interface Face {
  readonly family: string;
  readonly weight: string;
}

/** 첫 화면(뷰포트 안) 글자의 웹 글꼴 면: 계산된 font-family의 첫 이름이 @font-face 웹 글꼴인 것과 그 굵기. */
async function firstScreenFaces(page: Page): Promise<Face[]> {
  return page.evaluate(() => {
    const webFamilies = new Set(
      [...document.fonts].filter((face) => !face.family.includes("Fallback")).map((face) => face.family.replace(/^["']|["']$/g, "")),
    );
    const faces = new Map<string, { family: string; weight: string }>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const element = node.parentElement;
      if (element === null || (node.textContent ?? "").trim() === "") continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 || rect.bottom <= 0 || rect.top >= innerHeight) continue;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden") continue;
      const family = (style.fontFamily.split(",")[0] ?? "").trim().replace(/^["']|["']$/g, "");
      if (webFamilies.has(family)) faces.set(`${family} ${style.fontWeight}`, { family, weight: style.fontWeight });
    }
    return [...faces.values()];
  });
}

/** preload한 글꼴 파일의 면(@font-face 규칙에서 주소로 찾음). */
async function preloadedFaces(page: Page): Promise<Face[]> {
  return page.evaluate(() => {
    const hrefs = new Set([...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map((link) => new URL(link.href).pathname));
    const faces: { family: string; weight: string }[] = [];
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const url = /url\("?([^")]+)"?\)/.exec(rule.style.getPropertyValue("src"))?.[1];
        if (url !== undefined && hrefs.has(new URL(url, location.href).pathname)) {
          faces.push({ family: rule.style.getPropertyValue("font-family").replace(/^["']|["']$/g, ""), weight: rule.style.getPropertyValue("font-weight") });
        }
      }
    }
    return faces;
  });
}

/**
 * 첫 화면 글자가 쓰는 웹 글꼴 면이 모두 preload됐는지. exact면 preload한 면도 모두 첫 화면에 쓰여야 합니다(쓰지 않는 preload는 대역만 씀).
 * 랜딩은 412px 첫 화면에 맞춰 preload하므로 넓은 화면에서는 포함만 봅니다.
 */
export async function expectFirstScreenFontsPreloaded(page: Page, path: string, exact: boolean): Promise<void> {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  const key = (face: Face) => `${face.family} ${face.weight}`;
  const used = (await firstScreenFaces(page)).map(key).sort();
  const preloaded = (await preloadedFaces(page)).map(key).sort();
  expect(used.length, "첫 화면에 웹 글꼴 글자가 있음").toBeGreaterThan(0);
  if (exact) expect(preloaded, `${path} preload = 첫 화면 웹 글꼴`).toEqual(used);
  else expect(preloaded, `${path} preload ⊇ 첫 화면 웹 글꼴`).toEqual(expect.arrayContaining(used));
}

/** 요소들의 위쪽 끝과 높이. */
async function boxes(page: Page, selectors: readonly string[]): Promise<number[][]> {
  return page.evaluate(
    (list) =>
      list.map((selector) => {
        const rect = document.querySelector(selector)?.getBoundingClientRect();
        return rect === undefined ? [Number.NaN, Number.NaN] : [rect.top, rect.height];
      }),
    selectors,
  );
}

/** CDP로 요소 글자를 실제로 그린 글꼴 이름들. */
async function renderedFonts(page: Page, selector: string): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  await cdp.detach();
  return fonts.map((font) => font.familyName);
}

/**
 * 글꼴 응답을 붙잡아 대체 글꼴로 그리게 한 뒤 위치를 재고, 글꼴을 보낸 뒤 다시 잽니다. 제목은 처음에 시스템 글꼴(보정한 대체 글꼴), 나중에 웹 글꼴로
 * 그려져야 하고, 그 사이 요소들의 위치와 높이가 SHIFT_TOLERANCE_PX 안이어야 합니다.
 */
export async function expectNoShiftWhenFontsArrive(page: Page, path: string, title: string, others: readonly string[] = []): Promise<void> {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/fonts/*.woff2", async (route) => {
    await gate;
    await route.continue();
  });
  const selectors = [title, ...others];
  // 등장 움직임이 위치를 바꾸지 않게 합니다(사이트가 지키는 사용자 설정이라 화면 사양은 그대로).
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page.locator(title)).toBeVisible();
  await page.waitForTimeout(FALLBACK_SETTLE_MS);
  const withFallback = await boxes(page, selectors);
  const fallbackFonts = await renderedFonts(page, title);
  expect(
    fallbackFonts.some((name) => KO_FALLBACK_SYSTEM_FONTS.some((system) => name.startsWith(system))),
    `글꼴이 오기 전 제목을 보정한 대체 글꼴(${KO_FALLBACK_SYSTEM_FONTS.join(", ")})로 그림: ${fallbackFonts.join(", ")}`,
  ).toBe(true);
  release();
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(async () => (await renderedFonts(page, title)).some((name) => !KO_FALLBACK_SYSTEM_FONTS.some((system) => name.startsWith(system)))).toBe(true);
  const withWebFont = await boxes(page, selectors);
  for (const [index, selector] of selectors.entries()) {
    const [fallbackTop = Number.NaN, fallbackHeight = Number.NaN] = withFallback[index] ?? [];
    const [webTop = Number.NaN, webHeight = Number.NaN] = withWebFont[index] ?? [];
    expect(Math.abs(webTop - fallbackTop), `${path} ${selector} 위치(대체 ${fallbackTop}, 웹 ${webTop})`).toBeLessThanOrEqual(SHIFT_TOLERANCE_PX);
    expect(Math.abs(webHeight - fallbackHeight), `${path} ${selector} 높이(대체 ${fallbackHeight}, 웹 ${webHeight})`).toBeLessThanOrEqual(SHIFT_TOLERANCE_PX);
  }
}

/** 첫 화면 글꼴 파일 이름 표시(site-kit fonts/first-screen.ts의 `-first-`). */
const FIRST_SCREEN_FONT_MARK = "-first-";

/**
 * 첫 화면 글꼴(페이지가 열릴 때 보이는 글자만 담은 작은 파일)이 그 글자를 모두 덮는지: load 전에는 첫 화면 글꼴만 받습니다(빠진 글자가 있으면
 * 큰 사이트 전체 글꼴을 기다림). load 뒤에는 다음 화면을 위해 사이트 전체 글꼴을 받아 둡니다.
 */
export async function expectOnlyFirstScreenFontsBeforeLoad(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "load" });
  const fontRequests = () =>
    page.evaluate(() => {
      const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      const load = navigation?.loadEventStart ?? Number.POSITIVE_INFINITY;
      return performance
        .getEntriesByType("resource")
        .filter((entry) => new URL(entry.name).pathname.startsWith("/fonts/"))
        .map((entry) => ({ path: new URL(entry.name).pathname, beforeLoad: entry.startTime < load }));
    });
  const beforeLoad = (await fontRequests()).filter((request) => request.beforeLoad).map((request) => request.path);
  expect(beforeLoad.length, `${path} load 전에 첫 화면 글꼴을 받음`).toBeGreaterThan(0);
  expect(beforeLoad.filter((request) => !request.includes(FIRST_SCREEN_FONT_MARK)), `${path} load 전에는 첫 화면 글꼴만`).toEqual([]);
  await expect.poll(async () => (await fontRequests()).some((request) => !request.path.includes(FIRST_SCREEN_FONT_MARK)), `${path} load 뒤 사이트 전체 글꼴을 받아 둠`).toBe(true);
}
