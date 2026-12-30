// 토스판: 내려받기와 공유. 시험 화면에서는 토스의 저장 대신 브라우저로 내려받습니다.
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

async function openSheet(page: Page): Promise<TossApp> {
  const toss = new TossApp(page);
  await toss.open();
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
  // 쪽 수는 견본 응답의 글 길이에 따라 달라집니다. 지금 견본은 서른 쪽입니다.
  const pages = pdf.match(/\/Type \/Page\b/g)?.length ?? 0;
  expect(pages).toBeGreaterThanOrEqual(24);
  expect(pages).toBeLessThanOrEqual(34);
  await expect(toss.app.getByText(copy("toss-save.saved.toast"))).toBeVisible();
  await expect(toss.heading(copy("toss-save.title.head"))).toBeHidden();
});

test("파일의 그림: 가장자리에 검은 선이 없음", async ({ page }) => {
  const toss = await openSheet(page);
  const { data } = await save(page, toss, copy("toss-save.file.cta"));
  const pictures = [...data.toString("latin1").matchAll(/\/Filter \/DCTDecode[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(([, jpeg = ""]) => Buffer.from(jpeg, "latin1").toString("base64"));
  expect(pictures.length).toBeGreaterThan(20);
  const darkEdges = await page.evaluate((all) => Promise.all(all.map(async (base64) => {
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
    return brightness(0, height - 6, width, 1) - brightness(0, height - 1, width, 1) > 40 || brightness(width - 6, 0, 1, height) - brightness(width - 1, 0, 1, height) > 40;
  })), pictures);
  expect(darkEdges).not.toContain(true);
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
