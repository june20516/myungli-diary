// 결과지 칸이 화면에 들어올 때 차례로 붙입니다(design 신년 목표 명세 "공통" 움직임, 시안 b1.html IntersectionObserver).
// `data-reveal`이 붙으면 `.go`가 없는 `.reveal` 칸은 숨었다가 `.go`가 붙을 때 움직임이 처음부터 돕니다(resolution.css).
// JS가 없으면 이 표시가 없어 정적 HTML의 움직임이 바로 돌고, 움직임 줄이기면 모두 바로 보입니다.

/** 칸의 이만큼이 보이면 붙입니다(시안 값). */
const VISIBLE_RATIO = 0.25;

function inViewport(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  return rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
}

/** root 안 `.reveal`을 지켜보기 시작하고, 나중에 그린 칸을 더 지켜볼 함수를 돌려줍니다. */
export function startReveal(root: HTMLElement): (scope: ParentNode) => void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    const showAll = (scope: ParentNode): void => {
      for (const item of scope.querySelectorAll<HTMLElement>(".reveal")) item.classList.add("go");
    };
    showAll(root);
    return showAll;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("go");
        observer.unobserve(entry.target);
      }
    },
    { threshold: VISIBLE_RATIO },
  );
  const watch = (scope: ParentNode): void => {
    for (const item of scope.querySelectorAll<HTMLElement>(".reveal:not(.go)")) observer.observe(item);
  };
  // 이미 보이는 칸(첫 화면의 사진과 이름 쪽지)은 정적 HTML 움직임을 끊지 않게 바로 붙은 것으로 둡니다.
  for (const item of root.querySelectorAll<HTMLElement>(".reveal")) {
    if (inViewport(item)) item.classList.add("go");
  }
  root.dataset.reveal = "";
  watch(root);
  return watch;
}
