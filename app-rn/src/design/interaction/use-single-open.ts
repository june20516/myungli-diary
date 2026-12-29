import { useCallback, useRef } from 'react';

/**
 * 화면, 시트, 확인 창을 여는 동작을 한 번에 하나만 받습니다.
 *
 * 빠르게 두 번 눌러 같은 화면을 두 번 열거나 같은 요청을 두 번 보내지 않게 합니다. 돌려준 함수에 동작을 넘기면,
 * 그 동작이 끝날 때까지 온 다음 동작은 버립니다. 동작의 오류는 동작 안에서 처리합니다.
 */
export function useSingleOpen(): (action: () => Promise<void>) => void {
  const isOpening = useRef(false);
  return useCallback((action) => {
    if (isOpening.current) return;
    isOpening.current = true;
    void action().finally(() => {
      isOpening.current = false;
    });
  }, []);
}
