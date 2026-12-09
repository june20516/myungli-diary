// v2 하단 앱 막대 검사 공용(design 셀프 테스트 v2 앱 유도 버튼 명세 "확인", Endstate E4).
import { expect, type Locator, type Page } from "@playwright/test";

/** 휴대폰 결과 첫 화면(E4). Pixel 7 기기 값과 같습니다. */
export const PHONE = { width: 412, height: 915 } as const;

/** WCAG 상대 휘도 대비(rgb() 글자색과 바탕색). */
export function contrast(foreground: string, background: string): number {
  const luminance = (css: string): number => {
    const channels = css.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (channels?.length !== 3) throw new Error(`색 ${css}`);
    const [r = 0, g = 0, b = 0] = channels.map((value) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/** E4: 스크롤 0에서 막대가 첫 화면 안에 다 보이고, 대비 4.5 이상, 높이 44 이상. */
export async function expectBarOnFirstScreen(page: Page, bar: Locator): Promise<void> {
  await expect(bar).toBeVisible({ timeout: 1_200 });
  // 올라오는 움직임(0.85초 늦춤 + 0.3초)이 끝난 자리에서 잽니다.
  await expect.poll(() => bar.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  const measured = await bar.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return { top: rect.top, bottom: rect.bottom, height: rect.height, scrollY: window.scrollY, color: style.color, background: style.backgroundColor };
  });
  expect(measured.scrollY).toBe(0);
  expect(measured.top).toBeGreaterThanOrEqual(0);
  expect(measured.bottom).toBeLessThanOrEqual(PHONE.height);
  expect(measured.height).toBeGreaterThanOrEqual(44);
  expect(contrast(measured.color, measured.background)).toBeGreaterThanOrEqual(4.5);
}

/** 문항마다 답을 고릅니다(형광펜 뒤 다음 문항이 보일 때까지 기다림). */
export async function answerAll(page: Page, answers: readonly number[]): Promise<void> {
  for (const [index, answer] of answers.entries()) {
    const question = page.locator(`[data-question="${index}"]`);
    await expect(question).toBeVisible();
    await question.locator(`[data-option="${answer}"]`).click();
  }
}

export interface BirthInput {
  readonly date: string;
  readonly time?: string;
}

/**
 * v2 흐름(생년월일 장은 마지막 문항 뒤, AQ2 F1): 시작 → 문항 전부 → 생년월일 장에서 넣거나 건너뜀.
 * birth가 null이면 건너뜁니다.
 */
export async function finishV2(page: Page, testPath: string, answers: readonly number[], birth: BirthInput | null): Promise<void> {
  await page.goto(testPath);
  await page.locator("[data-view='start'] [data-go='q']").click();
  await answerAll(page, answers);
  await expect(page.locator("[data-view='about']")).toBeVisible();
  if (birth === null) {
    await page.locator("[data-about-skip]").click();
    return;
  }
  await page.locator("#about-date").fill(birth.date);
  if (birth.time !== undefined) await page.locator("#about-time").fill(birth.time);
  await page.locator("[data-about-next]").click();
}
