// 토스판 시험 화면을 다루는 손. 앱은 iframe 안에 있고, 결제 결과와 server는 바깥 시험 도구로 고릅니다.
import { expect, type FrameLocator, type Page } from "@playwright/test";
import { OUTCOME_KEY, REPORT_KEY, STORY_KEY } from "../toss/preview/shared.ts";
import type { ReportKind } from "../toss/preview/report-kinds.ts";
import { copy } from "./toss-copy.ts";

export class TossApp {
  readonly page: Page;
  readonly app: FrameLocator;
  constructor(page: Page) {
    this.page = page;
    this.app = page.frameLocator("#app");
  }

  /**
   * 시험은 가짜 server로 합니다. 진짜 staging server가 기본이라 열기 전에 골라 둡니다.
   * 첫머리도 꺼 두어 본문부터 봅니다. 첫머리의 시험은 story를 "default"로 엽니다.
   */
  async open(story: "off" | "default" = "off", report: ReportKind = "early"): Promise<void> {
    const choices = { [OUTCOME_KEY]: "ready", [REPORT_KEY]: report, ...(story === "off" ? { [STORY_KEY]: "off" } : {}) };
    await this.page.addInitScript((initial) => {
      for (const [key, value] of Object.entries(initial)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }, choices);
    await this.page.goto("/toss/");
    await expect(this.heading(copy("toss-home.hero.title"))).toBeVisible();
  }

  heading(name: string) { return this.app.getByRole("heading", { name }); }
  button(name: string) { return this.app.getByRole("button", { name, exact: true }); }
  tap(name: string) { return this.button(name).click(); }
  /** 토스가 그리는 바의 뒤로 가기 */
  back() { return this.page.getByRole("button", { name: "뒤로 가기" }).click(); }

  async choose(tool: "결제 결과" | "server" | "첫머리", label: string): Promise<void> {
    const panel = this.page.locator("#tool");
    await panel.evaluate((details: HTMLDetailsElement) => { details.open = true; });
    await this.page.getByLabel(tool).selectOption({ label });
    await panel.evaluate((details: HTMLDetailsElement) => { details.open = false; });
  }

  /** 미니앱을 닫고 새로 엶. 토스와 server의 기록만 남습니다. */
  async reopen(): Promise<void> {
    const close = this.page.getByRole("button", { name: "닫기", exact: true });
    if (await this.page.getByText("미니앱이 닫혔습니다.").isHidden()) await close.first().click();
    await this.page.getByRole("button", { name: "다시 열기" }).click();
    await expect(this.heading(copy("toss-home.hero.title"))).toBeVisible();
  }

  async fillBirth(name = "가람"): Promise<void> {
    await this.app.getByLabel(copy("toss-birth.name.label")).fill(name);
    await this.app.getByRole("textbox", { name: copy("toss-birth.date.label") }).fill("19900515");
    await this.app.getByLabel(copy("toss-birth.time.label")).fill("1430");
    await this.app.getByRole("radio", { name: copy("toss-birth.gender.female.label") }).check();
  }

  /** 첫 화면에서 구매 전 확인까지. */
  async toConfirm(name = "가람"): Promise<void> {
    await this.tap(copy("toss-home.start.cta"));
    await this.fillBirth(name);
    await this.tap(copy("toss-birth.next.cta"));
    await expect(this.heading(copy("toss-confirm.title.head", { name: name }))).toBeVisible();
  }

  reportTitle(name = "가람") { return this.app.getByRole("heading", { name: copy("toss-report.cover.title", { name }), exact: true }); }
  /** 사서 완성된 리포트까지. */
  async toReport(): Promise<void> {
    await this.buy();
    await expect(this.app.getByRole("navigation")).toBeVisible({ timeout: 15_000 });
  }

  /** 목록이나 첫 화면에서 완성된 리포트의 읽기 버튼 */
  readyRow(name = "가람") {
    return this.app.locator(".row").filter({ hasText: copy("toss-list.row.title", { name }) }).getByRole("button", { name: copy("toss-list.row.open.label"), exact: true });
  }

  pay() { return this.tap(copy("toss-confirm.pay.cta", { price: "가격 표시" })); }

  async buy(name = "가람"): Promise<void> {
    await this.toConfirm(name);
    await this.pay();
    await expect(this.heading(copy("toss-making.making.head", { name: name }))).toBeVisible();
  }

  /** 두 크기: 보통 폭, 가장 좁은 폭에 글자 두 배. 높이는 토스의 바를 뺀 앱 화면이 726입니다. */
  async resize(size: "normal" | "small-large-text"): Promise<void> {
    await this.page.setViewportSize({ width: size === "normal" ? 390 : 320, height: 780 });
    await this.app.locator("html").evaluate((html, fontSize) => { html.style.fontSize = fontSize; }, size === "normal" ? "" : "200%");
  }

  /** 두 크기 모두에서 버튼이 있는 곳까지 가면 안내도 함께 화면 안에 다 보이는지. 작은 화면에서는 띠가 글 끝에 있습니다. */
  async expectNoticeByButton(notice: string, button: string): Promise<void> {
    for (const size of ["normal", "small-large-text"] as const) {
      await this.resize(size);
      await this.app.locator(".dock").evaluate((dock) => { dock.scrollIntoView({ block: "nearest" }); });
      await expect(this.app.getByText(notice)).toBeInViewport({ ratio: 1 });
      await expect(this.button(button)).toBeInViewport({ ratio: 1 });
      await this.expectNoOverflow();
    }
  }

  /** 화면이 가로로 넘치지 않는지 */
  async expectNoOverflow(): Promise<void> {
    const extra = await this.app.locator("html").evaluate((html) => html.scrollWidth - html.clientWidth);
    expect(extra).toBe(0);
  }
}
