// v2 셀프 테스트 화면 검사 공용(AQ2, design quiz/v2.md 2절과 3절).
// * 소품 겹침(E7): `data-prop` 소품 상자(회전 뒤 바깥 사각형)가 보이는 글자 줄 상자, 버튼, 링크, 입력 칸과 가로 세로 모두 0.5px 넘게 겹치면 실패.
//   소품이 품은 글(도장)과 소품을 품은 버튼, 링크(선택지 하트, 2위 카드 링크)는 재지 않고, 하단 앱 막대는 뺍니다.
// * 글 자리(E11): `data-slot` 자리 글을 한글 "가"로 상한 길이, 상한 + 한 줄 몫으로 바꿔 넘칠 때 처리를 봅니다.
import { expect, type Page } from "@playwright/test";
import { loadSlots, type SlotSpec } from "../social/src/tests/slots.ts";

/** 받는 폭 둘(design v2.md: 360x740과 412x915). cap 배열의 순서와 같습니다. */
export const V2_VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 412, height: 915 },
] as const;

export interface Overlap {
  readonly prop: string;
  readonly other: string;
  readonly x: number;
  readonly y: number;
}

/** 지금 화면의 소품 겹침 목록(문서 전체). */
export function propOverlaps(page: Page): Promise<Overlap[]> {
  return page.evaluate(() => {
    const EPS = 0.5;
    const describe = (element: Element): string => {
      const slot = element.closest("[data-slot]")?.getAttribute("data-slot");
      const name = `${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? `.${element.className.trim().split(/\s+/).join(".")}` : ""}`;
      return slot ? `${name}[${slot}]` : name;
    };
    const shown = (element: Element): boolean => {
      if (element.closest("[hidden], [data-app-bar]")) return false;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const props = [...document.querySelectorAll("[data-prop]")].filter(shown);
    const boxes: { element: Element; rect: DOMRect; text: boolean }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || !node.textContent?.trim() || !shown(parent) || parent.closest("script, style, noscript, .sr")) continue;
      // 말줄임이나 줄 수 제한으로 잘린 글은 보이는 상자(넘침을 자르는 가장 가까운 조상)까지만 셉니다.
      let clip: DOMRect | null = null;
      for (let ancestor: Element | null = parent; ancestor !== null; ancestor = ancestor.parentElement) {
        if (getComputedStyle(ancestor).overflow !== "visible") {
          clip = ancestor.getBoundingClientRect();
          break;
        }
      }
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const raw of range.getClientRects()) {
        const left = Math.max(raw.left, clip?.left ?? raw.left);
        const right = Math.min(raw.right, clip?.right ?? raw.right);
        const top = Math.max(raw.top, clip?.top ?? raw.top);
        const bottom = Math.min(raw.bottom, clip?.bottom ?? raw.bottom);
        if (right - left > 0 && bottom - top > 0) boxes.push({ element: parent, rect: new DOMRect(left, top, right - left, bottom - top), text: true });
      }
    }
    for (const element of document.querySelectorAll("button, a[href], input, select, textarea")) {
      if (shown(element)) boxes.push({ element, rect: element.getBoundingClientRect(), text: false });
    }
    const overlaps: { prop: string; other: string; x: number; y: number }[] = [];
    for (const prop of props) {
      const a = prop.getBoundingClientRect();
      for (const { element, rect: b, text } of boxes) {
        if (prop.contains(element)) continue;
        if (!text && element.contains(prop)) continue;
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > EPS && y > EPS) overlaps.push({ prop: describe(prop), other: describe(element), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
      }
    }
    return overlaps;
  });
}

/** 움직임 줄이기에서 소품이 다 붙은 뒤 겹침이 없어야 합니다. */
export async function expectNoPropOverlap(page: Page, where: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  expect(await propOverlaps(page), `${where} 소품 겹침`).toEqual([]);
}

interface SlotRule {
  readonly lines: number;
  readonly overflow: SlotSpec["overflow"];
  readonly min: number | null;
  readonly cap: number;
  readonly slash: boolean;
}

export interface SlotProblem {
  readonly slot: string;
  readonly case: "cap" | "over";
  readonly problem: string;
}

/** design 표를 테스트 id(`...-v2`)와 폭으로 줄입니다. */
export function slotRules(testId: string, viewportIndex: 0 | 1): Record<string, SlotRule> {
  const spec = loadSlots(testId.replace(/-v2$/, ""));
  return Object.fromEntries(spec.map((slot) => [slot.slot, { lines: slot.lines, overflow: slot.overflow, min: slot.min, cap: slot.cap[viewportIndex], slash: slot.slash }]));
}

/**
 * 지금 화면에 보이는 글 자리마다 상한 길이 글과 상한 초과 글을 넣어 잽니다(v2.md 2절 "확인").
 * 상한 길이: 말줄임 없음, 글꼴 크기 그대로. 초과: wrap은 끝 줄 말줄임, shrink와 wrap-shrink는 글꼴 크기가 min 이상.
 * 두 경우 모두 가로 스크롤이 없고, 소품 겹침을 함께 잽니다. 끝나면 글을 되돌립니다.
 */
export async function checkSlots(page: Page, rules: Record<string, SlotRule>, where: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const problems: SlotProblem[] = [];
  for (const kind of ["cap", "over"] as const) {
    const found = await page.evaluate(
      async ({ rules: all, kind: current }) => {
        const frames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60))));
        const out: { slot: string; case: "cap" | "over"; problem: string }[] = [];
        const elements = [...document.querySelectorAll<HTMLElement>("[data-slot]")].filter((element) => {
          if (element.closest("[hidden], [data-app-bar]")) return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const saved = elements.map((element) => ({ element, html: element.innerHTML, style: element.getAttribute("style") }));
        const base = new Map<HTMLElement, number>();
        for (const element of elements) {
          element.style.removeProperty("font-size");
          base.set(element, Number.parseFloat(getComputedStyle(element).fontSize));
        }
        for (const element of elements) {
          const rule = all[element.dataset.slot ?? ""];
          if (!rule || rule.overflow === "fixed") continue;
          const perLine = Math.max(1, Math.floor(rule.cap / rule.lines));
          if (rule.slash && rule.lines > 1) {
            const pieces = Array.from({ length: current === "cap" ? rule.lines : rule.lines + 1 }, () => "가".repeat(perLine));
            element.innerHTML = pieces.join("<br>");
          } else {
            element.textContent = "가".repeat(current === "cap" ? rule.cap : rule.cap + perLine);
          }
        }
        await frames();
        // 바꾼 글자가 첫 화면 글꼴 부분 집합 밖이면 나머지 글꼴을 받고 다시 잴 때까지 기다립니다.
        await document.fonts.ready;
        await frames();
        await frames();
        for (const element of elements) {
          const slot = element.dataset.slot ?? "";
          const rule = all[slot];
          if (!rule || rule.overflow === "fixed") continue;
          const size = Number.parseFloat(getComputedStyle(element).fontSize);
          const start = base.get(element) ?? size;
          const clipped = rule.overflow === "shrink" ? element.scrollWidth > element.clientWidth + 1 : element.scrollHeight > element.clientHeight + 1;
          if (current === "cap") {
            if (clipped) out.push({ slot, case: current, problem: `말줄임(폭 ${element.clientWidth}, 글 ${element.scrollWidth}x${element.scrollHeight}, 상자 높이 ${element.clientHeight})` });
            if (Math.abs(size - start) > 0.01) {
              // 원래 크기로 되돌려 잰 폭(어디가 모자란지 보이게): 자리 폭/글 폭, 부모 폭과 형제 폭.
              element.style.fontSize = `${start}px`;
              const widths = `${element.clientWidth}/${element.scrollWidth}, 부모 ${element.parentElement?.clientWidth}, 형제 ${[...(element.parentElement?.children ?? [])].map((child) => Math.round(child.getBoundingClientRect().width)).join("+")}`;
              element.style.fontSize = `${size}px`;
              out.push({ slot, case: current, problem: `글꼴 ${start}px → ${size}px(${widths})` });
            }
          } else if (rule.overflow === "wrap") {
            if (!clipped) out.push({ slot, case: current, problem: "말줄임 없음(줄 수 제한이 걸리지 않음)" });
          } else if (rule.min !== null && size < rule.min - 0.01) {
            out.push({ slot, case: current, problem: `글꼴 ${size}px < min ${rule.min}px` });
          }
        }
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push({ slot: "(문서)", case: current, problem: `가로 스크롤 ${document.documentElement.scrollWidth}` });
        // 화면을 되돌리는 일은 겹침을 잰 뒤(아래 restoreSlots)에 합니다.
        (window as unknown as { __slotSaved?: typeof saved }).__slotSaved = saved;
        return out;
      },
      { rules, kind },
    );
    problems.push(...found);
    const overlaps = await propOverlaps(page);
    problems.push(...overlaps.map((overlap) => ({ slot: overlap.other, case: kind, problem: `소품 ${overlap.prop}과 ${overlap.x}x${overlap.y} 겹침` })));
    await page.evaluate(() => {
      const saved = (window as unknown as { __slotSaved?: { element: HTMLElement; html: string; style: string | null }[] }).__slotSaved ?? [];
      for (const { element, html, style } of saved) {
        element.innerHTML = html;
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      }
    });
  }
  expect(problems, `${where} 글 자리`).toEqual([]);
}
