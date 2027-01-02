// 토스판: 넘겨 보는 첫머리.
import { expect, test, type Page } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

/** 화면이 그려지는 간격을 정합니다. 시험 기계가 느려 첫머리가 저절로 멈추는 일이 없게 합니다. */
async function drawEvery(page: Page, gapMs: number): Promise<void> {
  await page.addInitScript((gap) => {
    const next = window.requestAnimationFrame.bind(window);
    let frame = 0;
    let now = 0;
    window.requestAnimationFrame = (callback) => next((time) => {
      if (time !== frame) { frame = time; now += gap; }
      callback(now);
    });
  }, gapMs);
}

async function openStory(page: Page, picture?: "멈춘 그림", gapMs = 16): Promise<TossApp> {
  await drawEvery(page, gapMs);
  const toss = new TossApp(page);
  await toss.open("default");
  if (picture !== undefined) await toss.choose("첫머리", picture);
  await toss.buy();
  await expect(toss.button(copy("toss-story.skip.cta"))).toBeVisible({ timeout: 15_000 });
  return toss;
}
/** 화면 낭독기가 읽는 "모두 몇 장면 가운데 몇 번째" */
const position = (toss: TossApp) => toss.app.locator(".steps");
const sceneCount = (toss: TossApp) => position(toss).locator("i").count();
async function expectAt(toss: TossApp, at: number): Promise<void> {
  await expect(position(toss)).toBeVisible();
  await expect(position(toss)).toHaveAccessibleName(copy("toss-story.position.label", { n: await sceneCount(toss), k: at }));
}
const backdrop = (toss: TossApp) => toss.app.locator(".story > .film");

test("처음 열 때만 먼저 나오고, 끝까지 넘기면 본문의 맨 위", async ({ page }) => {
  const toss = await openStory(page);
  const all = await sceneCount(toss);
  await expect(toss.button(copy("toss-story.previous.cta"))).toHaveCount(0);
  for (let at = 1; at < all; at++) {
    await expectAt(toss, at);
    await expect(toss.app.getByRole("heading", { level: 1 })).toBeFocused();
    await toss.tap(copy("toss-story.next.cta"));
  }
  await toss.tap(copy("toss-story.finish.cta"));
  await expect(toss.reportTitle()).toBeFocused();
  await expect(toss.reportTitle()).toBeInViewport();
  await toss.reopen();
  await toss.readyRow().click();
  await expect(toss.app.getByRole("navigation")).toBeVisible();
  await expect(toss.button(copy("toss-story.skip.cta"))).toHaveCount(0);
});

test("뒤로 가기는 앞 장면이고, 첫 장면에서는 나감", async ({ page }) => {
  const toss = await openStory(page);
  await toss.tap(copy("toss-story.next.cta"));
  await toss.tap(copy("toss-story.next.cta"));
  await toss.back();
  await expectAt(toss, 2);
  await toss.tap(copy("toss-story.previous.cta"));
  await expectAt(toss, 1);
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
});

test("첫머리를 마친 뒤 뒤로 가면 장면으로 돌아가지 않음", async ({ page }) => {
  const toss = await openStory(page);
  await toss.tap(copy("toss-story.next.cta"));
  await toss.tap(copy("toss-story.next.cta"));
  await toss.tap(copy("toss-story.skip.cta"));
  await expect(toss.reportTitle()).toBeFocused();
  await expect(toss.reportTitle()).toBeInViewport();
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
});

test("마지막 장면에서 처음부터 다시 보고, 뒤로 가면 나감", async ({ page }) => {
  const toss = await openStory(page);
  const all = await sceneCount(toss);
  for (let at = 1; at < all; at++) await toss.tap(copy("toss-story.next.cta"));
  await toss.tap(copy("toss-story.restart.cta"));
  await expectAt(toss, 1);
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
});

test("표지에서 다시 보고, 첫 장면에서 뒤로 가면 본문", async ({ page }) => {
  const toss = await openStory(page);
  await toss.tap(copy("toss-story.skip.cta"));
  await toss.tap(copy("toss-report.cover.story.cta"));
  await toss.tap(copy("toss-story.next.cta"));
  await toss.back();
  await expectAt(toss, 1);
  await toss.back();
  await expect(toss.app.getByRole("navigation")).toBeVisible();
  await toss.tap(copy("toss-report.cover.story.cta"));
  await expectAt(toss, 1);
  await toss.tap(copy("toss-story.next.cta"));
  await toss.tap(copy("toss-story.skip.cta"));
  await expect(toss.reportTitle()).toBeFocused();
  await toss.back();
  await expect(toss.heading(copy("toss-home.hero.title"))).toBeVisible();
});

test("누르기, 밀기, 방향키가 같은 일을 하고 한 번에 한 장면만", async ({ page }) => {
  const toss = await openStory(page);
  const scene = toss.app.locator(".story-scene");
  const box = await scene.boundingBox();
  if (box === null) throw new Error("장면이 보이지 않음");
  const y = box.y + 60;
  const swipe = async (from: number, to: number) => {
    await page.mouse.move(box.x + box.width * from, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, y, { steps: 4 });
    await page.mouse.up();
  };
  await page.mouse.click(box.x + box.width * 0.8, y);
  await expectAt(toss, 2);
  await page.mouse.click(box.x + box.width * 0.1, y);
  await expectAt(toss, 1);
  await swipe(0.8, 0.3);
  await expectAt(toss, 2);
  await swipe(0.3, 0.8);
  await expectAt(toss, 1);
  await page.keyboard.press("ArrowRight");
  await expectAt(toss, 2);
  await page.keyboard.press("ArrowLeft");
  await expectAt(toss, 1);
});

test("장면마다 스티커가 보이고, 마지막 장면에 받은 소품이 모두 모임", async ({ page }) => {
  const toss = await openStory(page);
  const stickers = toss.app.locator(".stick");
  const propsHere = async () => new Set(await toss.app.locator(".stick .prop").evaluateAll((images: HTMLImageElement[]) => images.map(({ src }) => src.replace(/^.*\/([a-z]+)-.*$/, "$1"))));
  const all = await sceneCount(toss);
  for (let at = 1; at <= all; at++) {
    await expectAt(toss, at);
    await expect(stickers.first()).toBeVisible();
    for (const sticker of await stickers.all()) await expect.poll(async () => (await sticker.boundingBox())?.width ?? 0).toBeGreaterThan(10);
    if (at < all) await toss.tap(copy("toss-story.next.cta"));
  }
  expect(await propsHere()).toEqual(new Set(["mugs", "certificate", "lantern", "book", "talk", "suitcase", "cup"]));
});

test("고르지 않으면 움직이는 그림", async ({ page }) => {
  const toss = await openStory(page);
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "moving");
});

test("움직임을 끄면 그림이 멈추고 장면은 그대로 넘김", async ({ page }) => {
  const toss = await openStory(page);
  await toss.tap(copy("toss-story.motion.cta.off"));
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "still");
  await toss.tap(copy("toss-story.next.cta"));
  await expectAt(toss, 2);
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "still");
  await toss.tap(copy("toss-story.motion.cta.on"));
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "moving");
});

test("느린 기기이면 저절로 멈추고, 직접 켜면 다시 멈추지 않음", async ({ page }) => {
  const toss = await openStory(page, undefined, 100);
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "still", { timeout: 10_000 });
  await expectAt(toss, 1);
  await toss.tap(copy("toss-story.motion.cta.on"));
  await page.waitForTimeout(3_000);
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "moving");
});

test("빠른 기기이면 재고 난 뒤에도 움직임", async ({ page }) => {
  const toss = await openStory(page);
  await page.waitForTimeout(3_000);
  await expect(backdrop(toss)).toHaveAttribute("data-picture", "moving");
});

test("동작 줄이기면 멈춘 그림", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(backdrop(await openStory(page))).toHaveAttribute("data-picture", "still");
});

/** 지금 화면에서 끝없이 움직이는 그림의 수 */
const movingPictures = (toss: TossApp) => toss.app.locator(".stickers").evaluateAll((all) =>
  all.flatMap((stickers) => stickers.getAnimations({ subtree: true })).filter((animation) => animation.effect?.getTiming().iterations === Infinity).length);

for (const [story, moves] of [["움직이는 그림", true], ["멈춘 그림", false]] as const) {
  test(`스위치 하나로 첫 화면, 만드는 중, 첫머리: ${story}`, async ({ page }) => {
    await drawEvery(page, 16);
    const toss = new TossApp(page);
    await toss.open("default");
    await toss.choose("첫머리", story);
    await expect(toss.app.locator(".front-page .sheep")).toBeVisible();
    expect(await movingPictures(toss) > 0).toBe(moves);
    await toss.buy();
    await expect(toss.app.locator(".waiting .sheep")).toBeVisible();
    expect(await movingPictures(toss) > 0).toBe(moves);
    await expect(toss.button(copy("toss-story.skip.cta"))).toBeVisible({ timeout: 15_000 });
    expect(await movingPictures(toss) > 0).toBe(moves);
    await expect(backdrop(toss)).toHaveAttribute("data-picture", moves ? "moving" : "still");
  });
}

test("WebGL이 안 되면 멈춘 그림", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await expect(backdrop(await openStory(page))).toHaveAttribute("data-picture", "still");
});

test("움직임을 끄거나 첫머리를 떠나면 막을 더 그리지 않음", async ({ page }) => {
  await page.addInitScript(() => {
    const { drawArrays } = WebGLRenderingContext.prototype;
    WebGLRenderingContext.prototype.drawArrays = function (...range) {
      document.documentElement.dataset.drawn = String(Number(document.documentElement.dataset.drawn ?? 0) + 1);
      drawArrays.apply(this, range);
    };
  });
  const toss = await openStory(page);
  const drawn = async () => Number(await toss.app.locator("html").getAttribute("data-drawn"));
  const drawnInHalfSecond = async () => {
    const before = await drawn();
    await page.waitForTimeout(500);
    return (await drawn()) - before;
  };
  expect(await drawnInHalfSecond()).toBeGreaterThan(0);
  await toss.tap(copy("toss-story.motion.cta.off"));
  expect(await drawnInHalfSecond()).toBe(0);
  await toss.tap(copy("toss-story.motion.cta.on"));
  expect(await drawnInHalfSecond()).toBeGreaterThan(0);
  await toss.tap(copy("toss-story.skip.cta"));
  await expect(toss.reportTitle()).toBeFocused();
  expect(await drawnInHalfSecond()).toBe(0);
});

test("끄면 첫머리도 다시 보기도 없이 본문부터", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  await toss.toReport();
  await expect(toss.button(copy("toss-report.cover.story.cta"))).toHaveCount(0);
});

test("가장 좁은 폭에 글자 두 배여도 넘치지 않고 버튼이 보임", async ({ page }) => {
  const toss = await openStory(page);
  await toss.resize("small-large-text");
  await toss.tap(copy("toss-story.next.cta"));
  for (const name of ["toss-story.skip.cta", "toss-story.previous.cta", "toss-story.next.cta"] as const) {
    await toss.button(copy(name)).scrollIntoViewIfNeeded();
    await expect(toss.button(copy(name))).toBeInViewport({ ratio: 1 });
  }
  await toss.expectNoOverflow();
});
