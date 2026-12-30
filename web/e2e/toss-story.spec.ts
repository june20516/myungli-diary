// 토스판: 넘겨 보는 첫머리. 켜기 전이라 시험 도구에서 켜고 봅니다(#1991).
import { expect, test, type Page } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

async function openStory(page: Page, picture = "움직이는 그림"): Promise<TossApp> {
  const toss = new TossApp(page);
  await toss.open();
  await toss.choose("첫머리", picture);
  await toss.buy();
  await expect(toss.button(copy("toss-story.skip.cta"))).toBeVisible({ timeout: 15_000 });
  return toss;
}
/** 화면 낭독기가 읽는 "모두 몇 장면 가운데 몇 번째" */
const position = (toss: TossApp) => toss.app.locator(".story-bars");
const sceneCount = (toss: TossApp) => position(toss).locator("i").count();
async function expectAt(toss: TossApp, at: number): Promise<void> {
  await expect(position(toss)).toBeVisible();
  await expect(position(toss)).toHaveAccessibleName(copy("toss-story.position.label", { n: await sceneCount(toss), k: at }));
}
const backdrop = (toss: TossApp) => toss.app.locator(".story-backdrop");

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

test("표지에서 다시 보고, 뒤로 가면 본문", async ({ page }) => {
  const toss = await openStory(page);
  await toss.tap(copy("toss-story.skip.cta"));
  await toss.tap(copy("toss-report.cover.story.cta"));
  await toss.tap(copy("toss-story.next.cta"));
  await toss.back();
  await expect(toss.app.getByRole("navigation")).toBeVisible();
  await toss.tap(copy("toss-report.cover.story.cta"));
  await expectAt(toss, 1);
  await toss.tap(copy("toss-story.skip.cta"));
  await expect(toss.reportTitle()).toBeFocused();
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

test("장면마다 양이 보이고, 마지막 장면에 받은 소품이 모두 모임", async ({ page }) => {
  const toss = await openStory(page);
  const pictures = toss.app.locator(".stickers img");
  const collected = new Set<string>();
  const all = await sceneCount(toss);
  for (let at = 1; at <= all; at++) {
    await expectAt(toss, at);
    for (const picture of await pictures.all()) {
      await expect.poll(async () => (await picture.boundingBox())?.width ?? 0).toBeGreaterThan(40);
      await expect(picture).toHaveJSProperty("complete", true);
    }
    const props = await toss.app.locator(".prop").evaluateAll((images: HTMLImageElement[]) => images.map(({ src }) => src));
    if (at === all) expect(new Set(props)).toEqual(collected);
    else { for (const src of props) collected.add(src); await toss.tap(copy("toss-story.next.cta")); }
  }
  expect(collected.size).toBeGreaterThan(0);
});

test("움직이는 그림은 스위치를 켜고 동작 줄이기가 아닐 때만", async ({ page }) => {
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

test("동작 줄이기면 멈춘 그림", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(backdrop(await openStory(page))).toHaveAttribute("data-picture", "still");
});

test("스위치로 멈춘 그림", async ({ page }) => {
  await expect(backdrop(await openStory(page, "멈춘 그림"))).toHaveAttribute("data-picture", "still");
});

test("WebGL이 안 되면 멈춘 그림", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await expect(backdrop(await openStory(page))).toHaveAttribute("data-picture", "still");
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
  for (const name of [copy("toss-story.skip.cta"), copy("toss-story.previous.cta"), copy("toss-story.next.cta")]) await expect(toss.button(name)).toBeInViewport({ ratio: 1 });
  await toss.expectNoOverflow();
});
