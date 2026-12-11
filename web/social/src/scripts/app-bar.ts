// 하단 고정 앱 막대(design 셀프 테스트 v2 앱 유도 버튼 명세 "겹치지 않기", AQ6 F28):
// 결과지 안 앱 버튼(`[data-app-inline]`)이나 생년월일 입력 칸이 화면에 들어오거나 입력 칸에 초점이 있으면 막대를 숨기고(숨은 동안 inert),
// 막대 높이(두 줄이면 늘어남)를 body 바닥 여백 변수로 넘깁니다. 공유, 나도 해 보기 같은 다른 주 버튼에서는 숨지 않습니다
// (숨으면 막대가 사라진 자리에 누를 앱 버튼이 없음, F28).

/** 막대를 숨기는 결과지 안 요소(신년 목표: 앱 버튼, 잠긴 칸의 생년월일 칸). */
export const RESOLUTION_BAR_AVOID = "[data-app-inline], .lock [data-birth]";

/** 신년 취미: 앱 버튼, 생년월일 건너뜀 칸의 생년월일 칸. */
export const HOBBY_BAR_AVOID = '[data-app-inline], [data-when="nobirth"] [data-birth]';

export function bindAppBar(bar: HTMLElement, root: HTMLElement, avoidSelector: string): void {
  const visible = new Set<Element>();
  let typing = false;
  const update = (): void => {
    const away = typing || visible.size > 0;
    bar.classList.toggle("away", away);
    bar.inert = away;
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      update();
    });
    // 상태가 바뀌며 붙고 떨어지는 요소(칸 밖 앱 버튼, showStates)도 따라 봅니다.
    const watched = new Set<Element>();
    const sync = (): void => {
      for (const element of root.querySelectorAll(avoidSelector)) {
        if (watched.has(element)) continue;
        watched.add(element);
        observer.observe(element);
      }
      for (const element of watched) {
        if (element.isConnected) continue;
        watched.delete(element);
        visible.delete(element);
        observer.unobserve(element);
      }
      update();
    };
    sync();
    new MutationObserver(sync).observe(root, { childList: true, subtree: true });
  }

  // 가상 키보드가 올라온 동안(입력 칸 초점)에도 숨깁니다.
  const isField = (target: EventTarget | null): boolean => target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
  root.addEventListener("focusin", (event) => {
    typing = isField(event.target);
    update();
  });
  root.addEventListener("focusout", () => {
    typing = false;
    update();
  });

  const setHeight = (): void => document.body.style.setProperty("--app-bar-height", `${bar.offsetHeight}px`);
  setHeight();
  if ("ResizeObserver" in window) new ResizeObserver(setHeight).observe(bar);
}
