// 첫머리의 끊김을 안드로이드 에뮬레이터의 Chrome에서 잽니다(E13). 쓰는 법은 docs/measure-story.md에 있습니다.
import { _android as android, type AndroidDevice, type Page } from "@playwright/test";
import { copy } from "../../e2e/toss-copy.ts";

const PORT = "47296";
const URL_ON_DEVICE = `http://127.0.0.1:${PORT}/toss/app/`;
/** 1은 이 기계 그대로, 4와 6은 CPU를 그만큼 늦춤 */
const SLOWDOWNS = [1, 4, 6];
const MAX_TRIES = 5;
const SCENE_MS = 1_500;
/** 초당 30장보다 느린 장 */
const SLOW_FRAME_MS = 34;

async function openStory(page: Page): Promise<void> {
  await page.goto(URL_ON_DEVICE);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("toss-preview-outcome", "ready");
    localStorage.setItem("toss-preview-story", "moving");
    const birth = { calendar: "solar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: false, time: { status: "unknown" }, gender: "female", timezone: "Asia/Seoul", place: { status: "not_asked" } };
    const report = { number: "TEST00000001", name: "가람", birth, status: "ready", createdAt: "2026-12-29T00:00:00Z" };
    localStorage.setItem("toss-preview-server", JSON.stringify({ tickets: [], made: [report] }));
  });
  await page.goto(`${URL_ON_DEVICE}#/report/TEST00000001`);
  await page.reload();
  await page.getByRole("button", { name: copy("toss-story.skip.cta") }).waitFor();
}

/** 장면을 끝까지 넘기는 동안 화면이 새로 그려진 간격(ms) */
async function measure(page: Page): Promise<readonly number[]> {
  return page.evaluate(async ({ next, sceneMs }) => {
    const gaps: number[] = [];
    let running = true;
    let before: number | null = null;
    const tick = (now: number) => {
      if (before !== null) gaps.push(now - before);
      before = now;
      if (running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const wait = () => new Promise((resolve) => { setTimeout(resolve, sceneMs); });
    const nextButton = () => [...document.querySelectorAll("button")].find(({ textContent }) => textContent === next);
    await wait();
    for (let button = nextButton(); button !== undefined; button = nextButton()) {
      button.click();
      await wait();
    }
    running = false;
    return gaps;
  }, { next: copy("toss-story.next.cta"), sceneMs: SCENE_MS });
}

function summarize(gaps: readonly number[]) {
  const sorted = [...gaps].sort((a, b) => a - b);
  const at = (ratio: number) => Number((sorted[Math.floor((sorted.length - 1) * ratio)] ?? 0).toFixed(1));
  return { "장 수": gaps.length, "가운데(ms)": at(0.5), "95%(ms)": at(0.95), "가장 긴(ms)": at(1), "느린 장(%)": Number((100 * gaps.filter((gap) => gap > SLOW_FRAME_MS).length / gaps.length).toFixed(1)) };
}

/** 에뮬레이터는 가끔 WebGL을 주지 않습니다. 그때는 브라우저를 새로 켜서 다시 합니다. */
async function measureMoving(device: AndroidDevice, slowdown: number) {
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const context = await device.launchBrowser({ args: ["--host-resolver-rules=MAP * ^NOTFOUND , EXCLUDE 127.0.0.1"] });
    try {
      const page = await context.newPage();
      await openStory(page);
      if (await page.locator(".story-backdrop").getAttribute("data-picture") !== "moving") continue;
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
      return summarize(await measure(page));
    } finally {
      await context.close();
    }
  }
  throw new Error("WebGL을 받지 못해 움직이는 그림을 재지 못했습니다");
}

const [device] = await android.devices();
if (device === undefined) throw new Error("켜진 에뮬레이터가 없습니다");
const property = async (name: string) => String(await device.shell(`getprop ${name}`)).trim();
const chrome = /versionName=(\S+)/.exec(String(await device.shell("dumpsys package com.android.chrome")))?.[1] ?? "모름";
console.log(`${device.model()}, Android ${await property("ro.build.version.release")}, Chrome ${chrome}`);
const rows: Record<string, ReturnType<typeof summarize>> = {};
for (const slowdown of SLOWDOWNS) rows[`CPU 1/${String(slowdown)}`] = await measureMoving(device, slowdown);
console.table(rows);
await device.close();
