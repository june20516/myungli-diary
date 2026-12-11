// 결과지 공용 동작(신년 취미, 신년 목표): 상태별 칸 보이기, 이미지 저장 버튼, 링크 보내기 버튼.
import type { ShareShape } from "../tests/types.ts";
import { shareImage, shareLink } from "./share.ts";

export function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`결과지에 ${selector}가 없음`);
  return element;
}

/**
 * `data-when` 칸은 그 이름의 깃발이 참일 때만 보입니다. `template[data-when-template]`은 깃발이 참일 때만 내용을 바로 뒤에 꺼내 붙이고
 * 거짓이면 뗍니다(그 상태에서만 DOM에 있어야 하는 요소, 예: 칸 밖 앱 버튼 `AppInline.astro`). 여러 번 불러도 하나만 붙습니다.
 */
export function showStates(root: ParentNode, flags: Readonly<Record<string, boolean>>): void {
  for (const element of root.querySelectorAll<HTMLElement>("[data-when]")) {
    element.hidden = !flags[element.dataset.when ?? ""];
  }
  for (const template of root.querySelectorAll<HTMLTemplateElement>("template[data-when-template]")) {
    const next = template.nextElementSibling;
    const placed = next instanceof HTMLElement && next.dataset.fromTemplate !== undefined ? next : null;
    const wanted = flags[template.dataset.whenTemplate ?? ""] === true;
    if (wanted && placed === null) {
      const block = template.content.firstElementChild?.cloneNode(true);
      if (!(block instanceof HTMLElement)) throw new Error("data-when-template이 비었음");
      block.dataset.fromTemplate = "";
      template.after(block);
    } else if (!wanted && placed !== null) {
      placed.remove();
    }
  }
}

/** 누르면 그림을 만들어 공유 시트(파일)나 내려받기로 내보내고 알림 줄에 결과를 씁니다. 만드는 동안 버튼을 막습니다. */
export function bindSaveImage(
  button: HTMLButtonElement,
  draw: () => Promise<Blob>,
  fileName: string,
  setStatus: (text: string) => void,
  notices: { readonly saved: string; readonly failed: string },
  /** 그림과 함께 보낼 글(없으면 파일만, AQ6 F29). */
  shareText?: string,
): void {
  button.addEventListener("click", () => {
    button.disabled = true;
    draw()
      .then((blob) => shareImage(blob, fileName, shareText))
      .then((outcome) => {
        if (outcome !== "cancelled") setStatus(notices.saved);
      })
      .catch(() => setStatus(notices.failed))
      .finally(() => {
        button.disabled = false;
      });
  });
}

/** 누르면 글과 주소를 공유 시트로, 안 되면 클립보드로 보냅니다. 둘 다 안 되면 주소창 주소를 복사하라고 알립니다(주소창에도 공유 표시가 있음). */
export function bindShareLink(
  button: HTMLElement,
  url: string,
  text: () => string,
  shape: ShareShape,
  setStatus: (text: string) => void,
  notices: { readonly copied: string; readonly failed: string },
): void {
  button.addEventListener("click", () => {
    shareLink(url, text(), shape)
      .then((outcome) => {
        if (outcome === "copied") setStatus(notices.copied);
      })
      .catch(() => setStatus(notices.failed));
  });
}
