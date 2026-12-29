// 토스판 시험 화면을 다루는 손. 앱은 iframe 안에 있고, 결제 결과와 server는 바깥 시험 도구로 고릅니다.
import { expect, type FrameLocator, type Page } from "@playwright/test";

export class TossApp {
  readonly page: Page;
  readonly app: FrameLocator;
  constructor(page: Page) {
    this.page = page;
    this.app = page.frameLocator("#app");
  }

  async open(): Promise<void> {
    await this.page.goto("/toss/");
    await expect(this.heading("태어난 날로 읽는 2027년의 366일")).toBeVisible();
  }

  heading(name: string) { return this.app.getByRole("heading", { name }); }
  button(name: string) { return this.app.getByRole("button", { name, exact: true }); }
  tap(name: string) { return this.button(name).click(); }
  /** 토스가 그리는 바의 뒤로 가기 */
  back() { return this.page.getByRole("button", { name: "뒤로 가기" }).click(); }

  async choose(tool: "결제 결과" | "server", label: string): Promise<void> {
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
    await expect(this.heading("태어난 날로 읽는 2027년의 366일")).toBeVisible();
  }

  async fillBirth(name = "가람"): Promise<void> {
    await this.app.getByLabel("부를 이름").fill(name);
    await this.app.getByRole("textbox", { name: "생년월일" }).fill("19900515");
    await this.app.getByLabel("태어난 시간").fill("1430");
    await this.app.getByRole("radio", { name: "여성" }).check();
  }

  /** 첫 화면에서 구매 전 확인까지. */
  async toConfirm(name = "가람"): Promise<void> {
    await this.tap("새로 보기");
    await this.fillBirth(name);
    await this.tap("다음");
    await expect(this.heading(`${name}의 리포트가 맞나요?`)).toBeVisible();
  }

  reportTitle(name = "가람") { return this.app.locator("h1", { hasText: new RegExp(`^${name}의 2027년$`) }); }
  /** 사서 완성된 리포트까지. */
  async toReport(): Promise<void> {
    await this.buy();
    await expect(this.app.getByRole("navigation", { name: "항목" })).toBeVisible({ timeout: 15_000 });
  }

  pay() { return this.tap("가격 표시 결제하기"); }

  async buy(name = "가람"): Promise<void> {
    await this.toConfirm(name);
    await this.pay();
    await expect(this.heading(`${name}의 2027년을 만들고 있어요`)).toBeVisible();
  }

  /** 화면이 가로로 넘치지 않는지 */
  async expectNoOverflow(): Promise<void> {
    const extra = await this.app.locator("html").evaluate((html) => html.scrollWidth - html.clientWidth);
    expect(extra).toBe(0);
  }
}
