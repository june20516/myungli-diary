import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';

/** 뒤로 가기로 화면을 닫는 동작. */
const goingBack: ReadonlySet<string> = new Set(['GO_BACK', 'POP']);

/**
 * `isBusy`인 동안 뒤로 갈 수 없게 합니다. 로그아웃처럼 앱이 화면을 걷는 것은 막지 않습니다.
 *
 * 일을 끝낸 바로 그 자리에서 화면을 닫으려면, 다시 그려지기 전이라 돌려준 함수를 먼저 부릅니다.
 */
export function useHoldGoingBack(isBusy: boolean): () => void {
  const navigation = useNavigation();
  const [isClearing, setClearing] = useState(false);
  const release = usePreventRemove(isBusy && !isClearing);

  // 막혔다는 알림은 일이 끝난 뒤에 올 수도 있습니다. `usePreventRemove`의 callback은 그때 불리지 않아 직접 받습니다.
  useEffect(
    () =>
      navigation.addListener('removePrevented', ({ data: { action } }) => {
        if (goingBack.has(action.type)) return;
        setClearing(true);
        release();
        navigation.dispatch(action);
      }),
    [navigation, release],
  );
  return release;
}
