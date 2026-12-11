// 하단 고정 앱 막대(design 셀프 테스트 v2 앱 유도 버튼 명세 "겹치지 않기", "가리지 않기"):
// 결과지 안 주 버튼이나 생년월일 입력 칸이 화면에 들어오거나 입력 칸에 초점이 있으면 막대를 숨기고(숨은 동안 inert),
// 막대 높이(두 줄이면 늘어남)를 body 바닥 여백 변수로 넘깁니다.

/** 막대와 겹치면 안 되는 결과지 안 요소(신년 목표: 7칸 앱 버튼, 공유, 나도 해 보기, 잠긴 칸의 생년월일 칸과 다시 보기 버튼). */
export const RESOLUTION_BAR_AVOID = ".luck a.press, [data-share], .me-too a.press, .lock [data-birth], [data-rejudge]";

/** 신년 취미: 7칸 앱 버튼, 공유, 나도 해 보기, 생년월일 건너뜀 칸의 생년월일 칸과 다시 보기 버튼. */
export const HOBBY_BAR_AVOID = '[data-when="birth"] a.btn.app, [data-share], [data-visitor-start], [data-when="nobirth"] [data-birth], [data-rejudge]';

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
    for (const element of root.querySelectorAll(avoidSelector)) observer.observe(element);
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
