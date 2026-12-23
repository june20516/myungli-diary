import { createStore } from 'zustand/vanilla';

export type SplashGate = ReturnType<typeof createSplashGate>;

/**
 * 스플래시 덮개와 광고 동의 창의 순서를 맞춥니다(D157 ⑦, V151). 창은 책 위에 뜨지 않습니다. 창을 띄우려는 쪽이
 * `clearForWindow`를 부르면 덮개가 책을 다 펼친 뒤 거두고 `markCleared`로 알립니다.
 */
export function createSplashGate(onGone?: () => void) {
  const store = createStore(() => ({ isClearRequested: false }));
  let isCovered = false;
  let waiting: (() => void)[] = [];

  function markCleared(): void {
    for (const resume of waiting) resume();
    waiting = [];
  }

  return {
    store,
    attach(): void {
      isCovered = true;
    },
    /** 덮개가 사라졌습니다. 기다리던 창은 바로 뜹니다. */
    detach(): void {
      isCovered = false;
      markCleared();
      onGone?.();
    },
    markCleared,
    /** 책을 거두고 바탕만 남으면 끝납니다. 덮개가 없으면 바로 끝납니다. */
    clearForWindow(): Promise<void> {
      if (!isCovered) return Promise.resolve();
      const cleared = new Promise<void>((resolve) => waiting.push(resolve));
      store.setState({ isClearRequested: true });
      return cleared;
    },
  };
}
