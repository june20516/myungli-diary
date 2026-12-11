// v2 글 자리 줄이기(design v2.md 2절): shrink와 wrap-shrink 자리가 넘치면 글꼴 크기를 1px씩 data-min까지 줄입니다.
// 글꼴을 다 불러온 뒤와 자리 크기가 바뀔 때(숨김에서 보임, 판정 뒤 글 채움, 화면 폭) 다시 잽니다. 움직임 없이 바로 바뀝니다.
// 줄 수와 말줄임은 styles/slots.css가 맡고, min까지 줄여도 넘치면 그 말줄임이 남습니다.

const FIT_SELECTOR = '[data-overflow="shrink"][data-min], [data-overflow="wrap-shrink"][data-min]';

/** 한 줄 자리는 가로, 여러 줄 자리는 줄 수 제한 뒤 세로로 넘치는지. */
export function overflows(element: HTMLElement): boolean {
  if (element.dataset.overflow === "shrink") return element.scrollWidth > element.clientWidth + 1;
  return element.scrollHeight > element.clientHeight + 1;
}

/** 처음 크기에서 다시 재어 넘치지 않을 때까지(또는 min까지) 1px씩 줄입니다. 숨은 자리는 건너뜁니다. */
export function fitSlot(element: HTMLElement): void {
  if (element.getClientRects().length === 0) return;
  element.style.removeProperty("font-size");
  const min = Number(element.dataset.min);
  let size = Number.parseFloat(getComputedStyle(element).fontSize);
  while (overflows(element) && size - 1 >= min) {
    size -= 1;
    element.style.fontSize = `${size}px`;
  }
}

/** root 안의 줄이는 자리를 지켜봅니다. 페이지마다 한 번 부릅니다. */
export function bindSlotFit(root: ParentNode = document): void {
  const elements = [...root.querySelectorAll<HTMLElement>(FIT_SELECTOR)];
  if (elements.length === 0) return;
  const fitAll = (): void => elements.forEach(fitSlot);
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) if (entry.target instanceof HTMLElement) fitSlot(entry.target);
  });
  elements.forEach((element) => observer.observe(element));
  void document.fonts.ready.then(fitAll);
  // 첫 화면 글꼴은 부분 집합이라, 그 밖의 글자가 들어오면 나머지 글꼴을 받은 뒤 다시 잽니다(대체 글꼴로 잰 크기를 남기지 않음).
  document.fonts.addEventListener("loadingdone", fitAll);
  // 판정 뒤 글만 바뀌고 자리 크기가 그대로인 경우(한 줄 자리)도 다시 잽니다.
  const mutations = new MutationObserver((records) => {
    const touched = new Set<HTMLElement>();
    for (const record of records) {
      const target = record.target instanceof HTMLElement ? record.target : record.target.parentElement;
      const slot = target?.closest<HTMLElement>(FIT_SELECTOR);
      if (slot) touched.add(slot);
    }
    touched.forEach(fitSlot);
  });
  elements.forEach((element) => mutations.observe(element, { childList: true, characterData: true, subtree: true }));
  document.addEventListener("astro:before-swap", () => {
    observer.disconnect();
    mutations.disconnect();
    document.fonts.removeEventListener("loadingdone", fitAll);
  }, { once: true });
}
