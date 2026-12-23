import { usePreventRemove } from 'expo-router';
import { useState } from 'react';

/** 뒤로 가기로 화면을 닫는 동작. */
const goingBack: ReadonlySet<string> = new Set(['GO_BACK', 'POP']);

/**
 * `isBusy`인 동안 뒤로 갈 수 없게 합니다. 로그아웃처럼 앱이 화면을 걷는 것은 막지 않습니다.
 *
 * 일을 끝낸 바로 그 자리에서 화면을 닫으려면, 다시 그려지기 전이라 돌려준 함수를 먼저 부릅니다.
 */
export function useHoldGoingBack(isBusy: boolean): () => void {
  const [isClearing, setClearing] = useState(false);
  return usePreventRemove(isBusy && !isClearing, ({ data, repeat }) => {
    if (goingBack.has(data.action.type)) return;
    setClearing(true);
    repeat();
  });
}
