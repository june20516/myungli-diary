import { useCallback, useEffect, useRef, useState } from 'react';
import type { ViewStyle } from 'react-native';

import type { ColorTokens } from '../tokens/gen/tokens';

/** 시트를 여는 누름. 시트가 닫힐 때 끝나는 Promise를 돌려주면 그동안 열림 표시가 남습니다. */
export type SheetPress = () => Promise<unknown> | undefined;

/** 시트를 연 칩의 테두리 굵기(`open.ring`, V129). */
export const OPEN_RING_WIDTH = 1.5;

export const openRing = (colors: ColorTokens): ViewStyle => ({
  borderWidth: OPEN_RING_WIDTH,
  borderColor: colors.actionPrimary,
});

/** 누름이 연 시트가 아직 열려 있는지 기억합니다. 닫히기 전에 다시 눌러도 마지막 시트가 닫힐 때 풀립니다. */
export function useSheetOpen(onPress: SheetPress | undefined): {
  isOpen: boolean;
  /** 칩에 그대로 다는 누름. 누를 수 없으면 undefined입니다. */
  press: (() => void) | undefined;
} {
  const [pending, setPending] = useState(0);
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const press = useCallback(() => {
    const closed = onPress?.();
    if (!closed) return;
    setPending((count) => count + 1);
    void closed.finally(() => {
      if (isMounted.current) setPending((count) => count - 1);
    });
  }, [onPress]);
  return { isOpen: pending > 0, press: onPress && press };
}
