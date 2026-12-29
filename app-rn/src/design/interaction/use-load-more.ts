import { useEffect, useEffectEvent, useRef } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** 끝까지 이만큼 남으면 다음 쪽을 받습니다. 목록 세 줄쯤입니다. */
const NEAR_END = 600;

/**
 * 목록의 끝에 가까워지면 다음 쪽을 받게 하는 스크롤 속성. 새 쪽이 짧아 여전히 끝에 가까우면 이어서 받습니다.
 *
 * `canLoad`는 다음 쪽이 있고 받는 중이 아닐 때만 켭니다. 받지 못한 뒤에는 꺼야 끝없이 다시 묻지 않습니다.
 */
export function useLoadMore(canLoad: boolean, loadMore: () => void) {
  const last = useRef({ content: 0, viewport: 0, offset: 0 });

  function loadNearEnd(change: Partial<(typeof last)['current']> = {}): void {
    last.current = { ...last.current, ...change };
    const { content, viewport, offset } = last.current;
    if (canLoad && viewport > 0 && content - viewport - offset < NEAR_END) loadMore();
  }

  const loadAgain = useEffectEvent(loadNearEnd);
  useEffect(() => {
    if (canLoad) loadAgain();
  }, [canLoad]);

  return {
    scrollEventThrottle: 16,
    onContentSizeChange: (_width: number, content: number) => {
      loadNearEnd({ content });
    },
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      loadNearEnd({ viewport: nativeEvent.layout.height });
    },
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      loadNearEnd({ offset: nativeEvent.contentOffset.y });
    },
  };
}
