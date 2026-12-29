// 화면 밖에 잠시 그려 자리를 재는 곳.
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const DESIGN_ROOT_PX = 16;
const FONTS = ['400 16px "Gowun Dodum"', "400 16px Pretendard", "600 16px Pretendard"];

/** WebView가 모든 글자에 곱하는 확대(Android 글자 크기 설정)를 되돌립니다. */
function undoTextZoom(stage: HTMLElement): void {
  const probe = document.createElement("div");
  probe.style.cssText = "font-size:100px;line-height:1;width:1em";
  probe.textContent = "가";
  stage.append(probe);
  const zoom = probe.offsetHeight / 100;
  probe.remove();
  if (Math.abs(zoom - 1) < 0.01) return;
  const elements = [...stage.querySelectorAll<HTMLElement>("*")].filter((element) => element instanceof HTMLElement);
  const sizes = elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  elements.forEach((element, index) => { element.style.fontSize = `${String((sizes[index] ?? DESIGN_ROOT_PX) / zoom)}px`; });
}

/**
 * content를 화면 밖에 그리고 use가 끝나면 지웁니다.
 * 파일과 그림의 글자 크기는 기기의 글자 확대를 따르지 않습니다(design README). 그리는 동안만 rem의 기준을 되돌리는데,
 * 한 번에 끝나는 일이라 화면에는 보이지 않습니다.
 */
export async function onStage<T>(content: ReactNode, use: (stage: HTMLElement) => T): Promise<T> {
  await Promise.all(FONTS.map((font) => document.fonts.load(font, "가")));
  const stage = document.createElement("div");
  stage.className = "save-stage";
  stage.setAttribute("aria-hidden", "true");
  document.body.append(stage);
  const root = createRoot(stage);
  const { style } = document.documentElement;
  const rootSize = style.fontSize;
  try {
    style.fontSize = `${String(DESIGN_ROOT_PX)}px`;
    flushSync(() => { root.render(content); });
    undoTextZoom(stage);
    return use(stage);
  } finally {
    style.fontSize = rootSize;
    root.unmount();
    stage.remove();
  }
}
