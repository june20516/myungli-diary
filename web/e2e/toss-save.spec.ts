// 토스판: 내려받기와 공유. 시험 화면에서는 토스의 저장 대신 브라우저로 내려받습니다.
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import type { ReportKind } from "../toss/preview/report-kinds.ts";
import type { NewYearReport } from "../toss/src/report/types.ts";
import { copy } from "./toss-copy.ts";

async function openSheet(page: Page, report: ReportKind = "early"): Promise<TossApp> {
  const toss = new TossApp(page);
  await toss.open("off", report);
  await toss.toReport();
  await toss.button(copy("toss-report.save.open.cta")).first().click();
  await expect(toss.heading(copy("toss-save.title.head"))).toBeVisible();
  return toss;
}

async function save(page: Page, toss: TossApp, button: string) {
  const [download] = await Promise.all([page.waitForEvent("download"), toss.tap(button)]);
  return { name: download.suggestedFilename(), data: await readFile(await download.path()) };
}

test("리포트를 PDF로 저장하면 시트가 닫히고 알림", async ({ page }) => {
  const toss = await openSheet(page);
  const { name, data } = await save(page, toss, copy("toss-save.file.cta"));
  expect(name).toBe("가람의 2027년.pdf");
  const pdf = data.toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  // 쪽 수는 견본 응답의 글 길이에 따라 달라집니다. 지금 견본은 마흔 쪽입니다.
  const pages = pdf.match(/\/Type \/Page\b/g)?.length ?? 0;
  expect(pages).toBeGreaterThanOrEqual(34);
  expect(pages).toBeLessThanOrEqual(44);
  await expect(toss.app.getByText(copy("toss-save.saved.toast"))).toBeVisible();
  await expect(toss.heading(copy("toss-save.title.head"))).toBeHidden();
});

/** 파일을 만드는 동안만 있는 쪽들을, 치워질 때 붙잡아 덩이의 글과 달력의 달, 칠한 날의 수로 남깁니다. */
async function keepFilePages(page: Page): Promise<void> {
  await page.addInitScript(() => {
    new MutationObserver((changes) => {
      for (const { removedNodes } of changes) for (const node of removedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        const pages = [...node.querySelectorAll(".leafpage")].map((leaf) => [...leaf.querySelectorAll(".body > div")].map((block) => block.textContent));
        if (pages.length === 0) continue;
        const { dataset } = document.documentElement;
        dataset.filePages = JSON.stringify(pages);
        dataset.fileMonths = [...node.querySelectorAll(".two-months .name")].map((name) => name.textContent).join();
        dataset.fileVeryGood = String(node.querySelectorAll(".two-months .d-very_good").length);
      }
    }).observe(document, { childList: true, subtree: true });
  });
}

test("파일의 쪽: 주제는 저마다 새 쪽에서 시작하고, 달의 만남은 그달과 한 덩이", async ({ page }) => {
  await keepFilePages(page);
  const toss = await openSheet(page);
  await save(page, toss, copy("toss-save.file.cta"));
  const pages = JSON.parse(await toss.app.locator("html").getAttribute("data-file-pages") ?? "[]") as string[][];
  const { newYear } = JSON.parse(await readFile(new URL("../../server/api/examples/new-year-report-me.json", import.meta.url), "utf8")) as { newYear: Pick<NewYearReport, "months" | "topics"> };
  for (const topic of ["work", "money", "people", "rest"] as const) {
    const lead = newYear.topics.find((one) => one.topic === topic)?.paragraphs[0]?.segments[0]?.text ?? "";
    expect(lead).not.toBe("");
    expect(pages.filter(([first]) => first?.startsWith(copy(`toss-report.topic.item.title.${topic}`) + lead))).toHaveLength(1);
  }
  const met = newYear.months.filter(({ meeting }) => meeting !== undefined);
  expect(met.length).toBeGreaterThan(0);
  for (const { text, meeting } of met) {
    const words = (value: typeof text | undefined) => value?.segments.map((segment) => segment.text).join("") ?? "";
    const [lead = ""] = text.segments.map((segment) => segment.text);
    expect(pages.flat().filter((block) => block.includes(lead) && block.includes(words(meeting?.text)))).toHaveLength(1);
  }
});

for (const [report, months, veryGood] of [["november", "11월,12월,2028년 1월,2028년 2월", 9], ["old", "2월,3월,4월,5월,6월,7월,8월,9월,10월,11월,12월,2028년 1월,2028년 2월", 42]] as const) {
  test(`파일의 달력(${report}): 날 수를 센 날부터 싣고, 칠한 날이 적힌 수와 같음`, async ({ page }) => {
    await keepFilePages(page);
    const toss = await openSheet(page, report);
    await save(page, toss, copy("toss-save.file.cta"));
    const html = toss.app.locator("html");
    await expect(html).toHaveAttribute("data-file-months", months);
    await expect(html).toHaveAttribute("data-file-very-good", String(veryGood));
    expect(await html.getAttribute("data-file-pages")).toContain(copy("toss-report.calendar.legend.label.veryGood", { n: veryGood }));
  });
}

test("파일의 한마디: 가장 좋은 날, 여행, 이름표, 약속의 날의 것이 저마다 자기 덩이에 한 번씩", async ({ page }) => {
  await keepFilePages(page);
  const toss = await openSheet(page, "similar");
  const notes = toss.app.locator("#best .text > .small.quiet, #trip .text > .small.quiet, [id^=tag-] .text > .small.quiet, #promise .text > .small.quiet", { hasText: /조심할 달|1월 1일/ });
  await expect(notes).toHaveCount(4);
  const texts = await notes.allTextContents();
  await save(page, toss, copy("toss-save.file.cta"));
  const blocks = (JSON.parse(await toss.app.locator("html").getAttribute("data-file-pages") ?? "[]") as string[][]).flat();
  for (const text of texts) expect(blocks.filter((block) => block.includes(text))).toHaveLength(1);
});

// 글의 길이에 따라 띠의 높이가 픽셀에 딱 맞지 않을 수 있어, 일부러 어긋나게도 해 봅니다.
for (const [height, extra] of [["견본 그대로", 0], ["픽셀에 맞지 않음", 0.17]] as const) test(`파일의 그림(띠의 높이: ${height}): 가장자리에 검은 선이 없고, 종이에 놓인 양이 잘리지 않음`, async ({ page }) => {
  const toss = await openSheet(page);
  await toss.app.locator("head").evaluate((head, more) => {
    const style = head.ownerDocument.createElement("style");
    style.textContent = `.leafpage :is(.band, .film) { padding-bottom: calc(24px + ${String(more)}px); }`;
    if (more > 0) head.append(style);
  }, extra);
  const { data } = await save(page, toss, copy("toss-save.file.cta"));
  const pictures = [...data.toString("latin1").matchAll(/\/Filter \/DCTDecode[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(([, jpeg = ""]) => Buffer.from(jpeg, "latin1").toString("base64"));
  expect(pictures.length).toBeGreaterThan(20);
  const flaws = await page.evaluate((all) => Promise.all(all.map(async (base64) => {
    const image = new Image();
    image.src = `data:image/jpeg;base64,${base64}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("canvas를 쓸 수 없음");
    context.drawImage(image, 0, 0);
    const brightness = (x: number, y: number, width: number, height: number) => {
      const { data: colors } = context.getImageData(x, y, width, height);
      return colors.reduce((sum, value, index) => (index % 4 === 3 ? sum : sum + value), 0) / (width * height * 3);
    };
    // 가장자리 한 줄이 여섯 줄 안쪽보다 갑자기 어두우면 선으로 보입니다.
    const { width, height } = canvas;
    const hasDarkLine = brightness(0, height - 6, width, 1) - brightness(0, height - 1, width, 1) > 40 || brightness(width - 6, 0, 1, height) - brightness(width - 1, 0, 1, height) > 40;
    // 맨 아래 줄의 양 끝이 종이면 줄 전체가 종이여야 합니다. 아니면 양의 발이 잘린 것입니다.
    const bottom = Array.from({ length: width }, (_, x) => brightness(x, height - 1, 1, 1));
    const isOnPaper = Math.min(bottom[0] ?? 0, bottom.at(-1) ?? 0) > 245;
    return [...(hasDarkLine ? ["검은 선"] : []), ...(isOnPaper && Math.min(...bottom) < 200 ? ["잘린 양"] : [])];
  })), pictures);
  expect(flaws.flat()).toEqual([]);
});

test("기기의 글자 크기를 키워도 파일은 같음", async ({ page }) => {
  const toss = await openSheet(page);
  // 만든 시각과 문서 id만 다릅니다.
  const drawn = ({ data }: { data: Buffer }) => data.toString("latin1").replace(/\/CreationDate \([^)]*\)/, "").replace(/\/ID \[[^\]]*\]/, "");
  const usual = await save(page, toss, copy("toss-save.file.cta"));
  await toss.app.locator("html").evaluate((html) => { html.style.fontSize = "200%"; });
  await toss.button(copy("toss-report.save.open.cta")).first().click();
  const zoomed = await save(page, toss, copy("toss-save.file.cta"));
  expect(drawn(zoomed) === drawn(usual)).toBe(true);
  expect(await toss.app.locator("html").evaluate((html) => html.style.fontSize)).toBe("200%");
});

test("공유 그림은 1080×1350 PNG이고 파일 이름에 이름이 없음", async ({ page }) => {
  const toss = await openSheet(page);
  const { name, data } = await save(page, toss, copy("toss-save.image.cta"));
  expect(name).toBe("2027.png");
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1080, 1350]);
});

test("글과 링크를 공유함: 이름과 생년월일은 없음", async ({ page }) => {
  const toss = await openSheet(page);
  await toss.tap(copy("toss-save.share.cta"));
  const shared = page.locator("#shared");
  await expect(shared).toContainText("토스 링크");
  await expect(shared).not.toContainText(/가람|1990|0515/);
});

test("저장하지 못하면 시트에 남아 알리고, 다시 누르면 저장됨", async ({ page }) => {
  const toss = await openSheet(page);
  await toss.choose("결제 결과", "오래된 토스 앱");
  await toss.tap(copy("toss-save.file.cta"));
  await expect(toss.app.getByText(copy("toss-save.failed.note"))).toBeVisible();
  await toss.choose("결제 결과", "성공");
  await save(page, toss, copy("toss-save.file.cta"));
  await expect(toss.app.getByText(copy("toss-save.saved.toast"))).toBeVisible();
});

test("뒤로 가면 시트만 닫힘", async ({ page }) => {
  const toss = await openSheet(page);
  await toss.back();
  await expect(toss.heading(copy("toss-save.title.head"))).toBeHidden();
  await expect(toss.reportTitle()).toBeVisible();
});

test("파일의 쪽: 색 띠로 시작해도 본문 상자가 제자리에 있음", async ({ page }) => {
  const toss = new TossApp(page);
  await toss.open();
  const offset = await toss.app.locator("body").evaluate((body) => {
    body.insertAdjacentHTML("beforeend", '<div class="report"><div class="leafpage"><div class="body"><div><div class="band">띠</div></div></div></div></div>');
    const top = (selector: string) => body.querySelector(selector)?.getBoundingClientRect().top ?? NaN;
    return { body: top(".leafpage > .body") - top(".leafpage"), band: top(".leafpage .band") - top(".leafpage") };
  });
  expect(offset).toEqual({ body: 32, band: 0 });
});

test("공유 시트에 저장될 그림이 먼저 보이고, 그 그림이 그대로 저장됨", async ({ page }) => {
  const toss = await openSheet(page);
  const preview = toss.app.getByRole("img", { name: "2027년 운세가 거의 같은 사람은" });
  await expect(preview).toBeVisible();
  const shown = await preview.evaluate(async (image: HTMLImageElement) => [...new Uint8Array(await (await fetch(image.src)).arrayBuffer())]);
  const { name, data } = await save(page, toss, copy("toss-save.image.cta"));
  expect(name).toBe("2027.png");
  expect(data.equals(Buffer.from(shown))).toBe(true);
});

test("생성형 AI 고지가 첫 화면, 리포트의 끝, 파일, 공유 그림에 있음", async ({ page }) => {
  // 파일과 그림은 화면 밖에 잠시 그려지므로, 치워질 때 글을 붙잡습니다.
  await page.addInitScript(() => {
    new MutationObserver((changes) => {
      for (const { removedNodes } of changes) for (const node of removedNodes) {
        if (node instanceof HTMLElement) document.documentElement.dataset.drawn = `${document.documentElement.dataset.drawn ?? ""}${node.textContent}`;
      }
    }).observe(document, { childList: true, subtree: true });
  });
  const toss = new TossApp(page);
  await toss.open();
  await expect(toss.app.getByText(copy("toss-home.notice.item.ai"))).toBeVisible();
  await toss.toReport();
  await expect(toss.app.getByText(copy("toss-report.closing.ai.note"))).toBeVisible();
  const drawn = () => toss.app.locator("html").getAttribute("data-drawn");
  await toss.app.locator("html").evaluate((html) => { delete html.dataset.drawn; });
  await toss.button(copy("toss-report.save.open.cta")).first().click();
  await expect.poll(drawn).toContain(copy("toss-save.image.ai.note"));
  await save(page, toss, copy("toss-save.file.cta"));
  expect(await drawn()).toContain(copy("toss-report.closing.ai.note"));
});
