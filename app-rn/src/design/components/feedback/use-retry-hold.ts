import { useState } from 'react';

import { SKELETON_DELAY } from './skeleton';

export interface RetryHold {
  /** 지금 skeleton을 보여야 하는지. */
  readonly isHolding: boolean;
  /** 다시 시도를 부르고 붙잡기를 시작합니다. */
  readonly retry: (action: () => unknown) => void;
}

/**
 * 오류의 다시 시도를 누르면 그 자리에 skeleton을 붙잡아 둡니다(A126 ①).
 *
 * 곧바로 다시 실패해도 누른 것이 보이게 `minDuration`만큼은 두고, 다시 시도가 돌려준 일과 받는 중(`isFetching`)이
 * 모두 끝나면 풉니다.
 */
export function useRetryHold(isFetching: boolean, minDuration = SKELETON_DELAY): RetryHold {
  const [phase, setPhase] = useState<'idle' | 'retrying' | 'settling'>('idle');
  const isDone = phase === 'settling' && !isFetching;
  if (isDone) setPhase('idle');

  return {
    isHolding: phase !== 'idle' && !isDone,
    retry(action) {
      setPhase('retrying');
      // 실패는 값의 오류로 화면에 다시 나오므로 여기서는 끝난 것만 봅니다.
      void Promise.allSettled([wait(minDuration), run(action)]).then(() => {
        setPhase('settling');
      });
    },
  };
}

const run = async (action: () => unknown): Promise<void> => {
  await action();
};

const wait = (duration: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, duration);
  });
