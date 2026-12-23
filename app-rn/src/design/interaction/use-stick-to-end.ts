import { type RefObject, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';

/** 끝으로 보는 오차. */
const TOLERANCE = 1;

/**
 * 끝까지 내린 스크롤은 내용이나 아래 여백이 늘어도 새 끝에 붙어 있게 합니다(#936).
 *
 * 하단 배너처럼 늦게 자라는 것이 마지막 내용을 다시 가리지 않게 합니다. 손으로 움직이는 중이면 끊지 않고, 끝난 뒤에
 * 맞춥니다. 끝에서 다음 쪽을 받는 목록에는 쓰지 않습니다. 새 끝에 닿아 연달아 받게 됩니다.
 */
export function useStickToEnd(scroll: RefObject<ScrollViewInstance | null>) {
  const last = useRef({ content: 0, viewport: 0, offset: 0 });
  const isMoving = useRef(false);
  const isWaiting = useRef(false);

  /** 내용이 화면보다 짧으면 맨 위가 곧 끝이지만, 길어져도 맨 위에 둡니다. */
  const isAtEnd = () => {
    const { content, viewport, offset } = last.current;
    const end = content - viewport;
    return end > 0 && offset >= end - TOLERANCE;
  };

  const goToEnd = () => {
    isWaiting.current = false;
    scroll.current?.scrollToEnd({ animated: false });
  };

  const settle = () => {
    isMoving.current = false;
    if (isWaiting.current) goToEnd();
  };

  function resize(change: { content?: number; viewport?: number }): void {
    const wasAtEnd = isAtEnd();
    const before = last.current;
    last.current = { ...before, ...change };
    const isLonger =
      last.current.content - last.current.viewport > before.content - before.viewport;
    if (!isLonger || !wasAtEnd) return;
    if (isMoving.current) isWaiting.current = true;
    else goToEnd();
  }

  return {
    scrollEventThrottle: 16,
    onContentSizeChange: (_width: number, content: number) => {
      resize({ content });
    },
    onLayout: ({ nativeEvent }: { nativeEvent: { layout: { height: number } } }) => {
      resize({ viewport: nativeEvent.layout.height });
    },
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { y } = nativeEvent.contentOffset;
      // 예전 끝에서 위로 떠났으면 기다리던 것을 그만둡니다.
      if (y < last.current.offset - TOLERANCE) isWaiting.current = false;
      last.current = { ...last.current, offset: y };
    },
    onScrollBeginDrag: () => {
      isMoving.current = true;
    },
    onScrollEndDrag: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      // 튕겨 나가면 `onMomentumScrollEnd`에서 끝납니다.
      if (!nativeEvent.velocity?.y) settle();
    },
    onMomentumScrollEnd: settle,
  };
}
