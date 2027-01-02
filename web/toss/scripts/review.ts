// 사람이나 에이전트가 읽어 볼 것을 견본마다 뽑습니다. 낭독기가 읽는 차례와 이름은 글로, 특별한 날을 모아 보는 화면은 그림 한 장으로.
// 쓰는 법은 docs/review-toss.md에 있습니다.
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import { preview } from "vite";
import { LOCAL_ONLY } from "../../e2e/playwright.config.ts";
import { copy } from "../../e2e/toss-copy.ts";
import { REPORT_LABELS } from "../preview/report-kinds.ts";

const PORT = 47299;
const APP = `http://127.0.0.1:${String(PORT)}/app/`;
const OUT = fileURLToPath(new URL("../../.local/toss-review/", import.meta.url));
const NUMBER = "TEST00000001";
const PHONE = { width: 390, height: 844 };
/** 리포트를 굴리지 않고 찍어, 위에 붙는 항목 띠가 그림을 가리지 않게 합니다. */
const WHOLE = { width: 390, height: 6000 };

/** 이미 산 리포트 하나가 있는 기기. 생년월일은 가상입니다. */
function savedState(kind: string): Readonly<Record<string, string>> {
  const birth = { calendar: "solar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: false, time: { status: "unknown" }, gender: "female", timezone: "Asia/Seoul", place: { status: "not_asked" } };
  const report = { number: NUMBER, name: "가람", birth, status: "ready", createdAt: "2026-12-29T00:00:00Z" };
  return {
    "toss-preview-outcome": "ready",
    "toss-preview-story": "still",
    "toss-preview-report": kind,
    "toss-preview-server": JSON.stringify({ tickets: [], made: [report] }),
  };
}

/** 첫머리를 장면마다 읽고 본문을 엽니다. */
async function readStory(page: Page): Promise<string> {
  const scenes: string[] = [];
  const steps = page.locator(".steps i");
  await steps.first().waitFor();
  const count = await steps.count();
  for (let k = 1; k <= count; k++) {
    await page.getByRole("img", { name: copy("toss-story.position.label", { n: count, k }), exact: true }).waitFor();
    scenes.push(`# 장면 ${String(k)}\n${await page.locator("main.story").ariaSnapshot()}`);
    await page.getByRole("button", { name: copy(k < count ? "toss-story.next.cta" : "toss-story.finish.cta"), exact: true }).click();
  }
  await page.locator("main.report").waitFor();
  return scenes.join("\n\n");
}

/** 본문을 처음부터 끝까지, 이어서 눌러야 나오는 것(열두 달의 나머지 달, 월별로 보기)을 읽습니다. */
async function readReport(page: Page): Promise<string> {
  const parts = [`# 본문\n${await page.locator("main.report").ariaSnapshot()}`];
  const months = page.getByRole("group", { name: copy("toss-report.month.section.head") }).getByRole("button");
  for (const month of await months.all()) {
    if (await month.getAttribute("aria-pressed") === "true") continue;
    await month.click();
    await month.and(page.locator('[aria-pressed="true"]')).waitFor();
    parts.push(`# 열두 달: ${await month.innerText()}\n${await page.locator("#month").ariaSnapshot()}`);
  }
  const byMonth = page.getByRole("button", { name: copy("toss-report.special.all.view.label.month"), exact: true });
  if (await byMonth.isVisible()) {
    await byMonth.click();
    parts.push(`# 월별로 보기\n${await page.locator("#days").ariaSnapshot()}`);
  }
  return parts.join("\n\n");
}

async function review(browser: Browser, kind: string): Promise<void> {
  const context = await browser.newContext({ viewport: PHONE, deviceScaleFactor: 2, reducedMotion: "reduce", locale: "ko-KR" });
  await context.addInitScript((state) => { for (const [key, value] of Object.entries(state)) localStorage.setItem(key, value); }, savedState(kind));
  const page = await context.newPage();
  await page.goto(`${APP}#/report/${NUMBER}`);
  await writeFile(`${OUT}${kind}-story.txt`, await readStory(page));

  await page.setViewportSize(WHOLE);
  const days = page.locator("#days");
  // 특별한 날이 하나도 없는 사람에게는 이 화면이 없습니다.
  if (await days.count() > 0) await days.screenshot({ path: `${OUT}${kind}-days.png` });
  await writeFile(`${OUT}${kind}-report.txt`, await readReport(page));
  await context.close();
}

const kinds = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(REPORT_LABELS);
const unknown = kinds.filter((kind) => !Object.hasOwn(REPORT_LABELS, kind));
if (unknown.length > 0) throw new Error(`모르는 견본: ${unknown.join(", ")}. 고를 수 있는 것: ${Object.keys(REPORT_LABELS).join(", ")}`);

await mkdir(OUT, { recursive: true });
const server = await preview({
  configFile: false,
  root: fileURLToPath(new URL("..", import.meta.url)),
  build: { outDir: "../social/dist/toss" },
  preview: { host: "127.0.0.1", port: PORT, strictPort: true },
});
const browser = await chromium.launch({ args: [LOCAL_ONLY] });
try {
  for (const kind of kinds) {
    await review(browser, kind);
    console.log(`${kind}: ${REPORT_LABELS[kind as keyof typeof REPORT_LABELS]}`);
  }
  console.log(`${OUT}에 있습니다.`);
} finally {
  await browser.close();
  await server.close();
}
