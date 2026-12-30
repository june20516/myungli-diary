// 토스판: 돈을 낸 사람이 불안해지는 화면들(AQ9). 다음에 할 일과 물어볼 곳이 보이고, 큰 글자에서도 아래 띠가 글을 가리지 않습니다.
import { expect, test, type Page } from "@playwright/test";
import { TossApp } from "./toss-app.ts";
import { copy } from "./toss-copy.ts";

/** 토스의 바를 뺀 앱 화면이 320x568(design이 잰 크기) */
const SMALL_SCREEN = { width: 320, height: 622 };

const ORDERS = {
  "승인 대기": "toss-order.pending.head",
  "스토어 확인 실패": "toss-order.store.head",
  "모르는 오류": "toss-order.unknown.head",
} as const;

async function atConfirm(page: Page, scenario?: string): Promise<TossApp> {
  const toss = new TossApp(page);
  await toss.open();
  if (scenario !== undefined) await toss.choose("결제 결과", scenario);
  await toss.toConfirm();
  return toss;
}

/** 결제하고 리포트를 만들기 전에 닫힌 앱을 다시 엶 */
async function withTicket(page: Page): Promise<TossApp> {
  const toss = await atConfirm(page, "지급 뒤 리포트 전에 꺼짐");
  await toss.pay();
  await expect(page.getByText("미니앱이 닫혔습니다.")).toBeVisible();
  await toss.reopen();
  await expect(toss.button(copy("toss-home.resume.cta"))).toBeVisible();
  return toss;
}

async function failedReport(page: Page): Promise<TossApp> {
  const toss = new TossApp(page);
  await toss.open();
  await toss.choose("server", "리포트를 만들지 못함");
  await toss.buy();
  await expect(toss.heading(copy("toss-making.failed.head"))).toBeVisible({ timeout: 15_000 });
  return toss;
}

const SCREENS: Readonly<Record<string, (page: Page) => Promise<TossApp>>> = {
  "이어서 만들 것이 있는 첫 화면": withTicket,
  "구매 전 확인": (page) => atConfirm(page),
  "구매 전 확인, 결제되지 않음": async (page) => {
    const toss = await atConfirm(page, "살 수 없는 기기나 계정");
    await toss.pay();
    await expect(toss.app.getByText(copy("toss-confirm.unsupported.note"))).toBeVisible();
    return toss;
  },
  ...Object.fromEntries(Object.entries(ORDERS).map(([scenario, head]) => [scenario, async (page: Page) => {
    const toss = await atConfirm(page, scenario);
    await toss.pay();
    await expect(toss.heading(copy(head))).toBeVisible();
    return toss;
  }])),
  "만드는 중": async (page) => {
    const toss = new TossApp(page);
    await toss.open();
    await toss.choose("server", "오래 걸림");
    await toss.buy();
    return toss;
  },
  "만들지 못함": failedReport,
  "다시 만들기도 실패": async (page) => {
    const toss = await failedReport(page);
    await toss.choose("server", "server 오류");
    await toss.tap(copy("toss-making.retry.cta"));
    await expect(toss.app.getByText(copy("toss-making.retry-failed.note"))).toBeVisible();
    return toss;
  },
  "같은 사주": async (page) => {
    const toss = new TossApp(page);
    await toss.open();
    await toss.buy();
    await toss.reopen();
    await toss.tap(copy("toss-home.start.cta"));
    await toss.fillBirth();
    await toss.tap(copy("toss-birth.next.cta"));
    await expect(toss.button(copy("toss-same.again.cta"))).toBeVisible();
    return toss;
  },
  "빈 목록": async (page) => {
    const toss = new TossApp(page);
    await toss.open();
    await toss.app.locator("html").evaluate(() => { location.hash = "/list"; });
    await expect(toss.app.getByText(copy("toss-list.empty.body"))).toBeVisible();
    return toss;
  },
};

/** 어디까지 밀어도 글이 띠에 가려 읽을 수 없는 곳이 있는지. design의 money.py와 같은 잣대입니다. */
async function hiddenByDock(toss: TossApp) {
  return toss.app.locator("html").evaluate((html) => {
    window.scrollTo(0, 1e6);
    const dock = document.querySelector(".dock");
    const last = [...document.querySelectorAll("main p, main button, main a")].at(-1);
    if (dock === null || last === undefined) throw new Error("띠나 글이 없음");
    const covered = Math.max(0, last.getBoundingClientRect().bottom - dock.getBoundingClientRect().top);
    window.scrollTo(0, 0);
    const { top, bottom } = dock.getBoundingClientRect();
    const screen = html.clientHeight;
    return { covered: Math.round(covered), dockShare: Math.max(0, Math.min(screen, bottom) - Math.max(0, top)) / screen };
  });
}

for (const [name, open] of Object.entries(SCREENS)) {
  test(`${name}: 가장 작은 화면에서 띠가 글을 가리지 않음`, async ({ page }, info) => {
    const toss = await open(page);
    await page.setViewportSize(SMALL_SCREEN);
    for (const scale of [100, 200]) {
      await toss.app.locator("html").evaluate((html, size) => { html.style.fontSize = `${String(size)}%`; }, scale);
      await toss.expectNoOverflow();
      const { covered, dockShare } = await hiddenByDock(toss);
      expect(covered, `글자 ${String(scale)}%에서 가린 높이`).toBe(0);
      expect(dockShare, `글자 ${String(scale)}%에서 띠가 덮은 몫`).toBeLessThan(0.45);
      if (process.env.SHOTS !== undefined) await page.screenshot({ path: `${process.env.SHOTS}/${String(info.workerIndex)}-${name}-${String(scale)}.png` });
    }
  });
}

test("이미 결제했으면 첫 화면의 버튼은 이어서 만들기 하나, 가격은 없음", async ({ page }) => {
  const toss = await withTicket(page);
  await expect(toss.button(copy("toss-home.resume.cta"))).toHaveCount(1);
  await expect(toss.button(copy("toss-home.start.cta"))).toHaveCount(0);
  await expect(toss.app.getByText(copy("toss-home.price.note", { price: "가격 표시" }))).toHaveCount(0);
});

test("결제 버튼보다 위에 담긴 것, 보관 기한, 환불, 미성년자 고지가 있음", async ({ page }) => {
  const toss = await atConfirm(page);
  const text = await toss.app.locator("main").innerText();
  const places = ["toss-confirm.inside.item.label.glance", "toss-confirm.keep.head", "toss-confirm.refund.body", "toss-confirm.minor.body", "toss-confirm.contact.note"] as const;
  const order = places.map((slot) => text.indexOf(copy(slot)));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

for (const [scenario, head] of Object.entries(ORDERS)) {
  test(`${scenario}: 물어볼 곳이 보임`, async ({ page }) => {
    const toss = await atConfirm(page, scenario);
    await toss.pay();
    await expect(toss.heading(copy(head))).toBeVisible();
    await expect(toss.app.getByText(copy("toss-order.contact.note"))).toBeVisible();
    await expect(toss.app.getByRole("link", { name: "support@myungli-diary.app" })).toBeVisible();
    await expect(toss.app.getByText(copy("toss-order.pending.money.note"))).toHaveCount(scenario === "승인 대기" ? 1 : 0);
  });
}

test("만들지 못하면 리포트 번호와 물어볼 곳이 보임", async ({ page }) => {
  const toss = await failedReport(page);
  await expect(toss.app.locator(".number")).toHaveText(/^TEST\d+$/);
  await expect(toss.app.getByText(copy("toss-making.contact.note"))).toBeVisible();
  await expect(toss.app.getByRole("link", { name: "support@myungli-diary.app" })).toBeVisible();
});

/** 글자를 키운 작은 화면에서는 띠가 글 끝에 있습니다. 거기서도 알림은 찾지 않아도 보여야 합니다. */
test("글자를 키운 작은 화면: 결제를 누른 뒤의 이유가 바로 보임", async ({ page }) => {
  const toss = await atConfirm(page, "살 수 없는 기기나 계정");
  await toss.resize("small-large-text");
  await toss.pay();
  await expect(toss.app.getByText(copy("toss-confirm.unsupported.note"))).toBeInViewport({ ratio: 1 });
});

test("글자를 키운 작은 화면: 결제되지 않은 것을 확인하고 돌아오면 알림이 바로 보임", async ({ page }) => {
  const toss = await atConfirm(page, "모르는 오류");
  await toss.resize("small-large-text");
  await toss.pay();
  await toss.tap(copy("toss-order.check.cta"));
  await expect(toss.app.getByText(copy("toss-confirm.not-paid.note"))).toBeInViewport({ ratio: 1 });
});

test("글자를 키운 작은 화면: 다시 만들기가 실패하면 알림이 바로 보임", async ({ page }) => {
  const toss = await failedReport(page);
  await toss.resize("small-large-text");
  await toss.choose("server", "server 오류");
  await toss.tap(copy("toss-making.retry.cta"));
  await expect(toss.app.getByText(copy("toss-making.retry-failed.note"))).toBeInViewport({ ratio: 1 });
});
