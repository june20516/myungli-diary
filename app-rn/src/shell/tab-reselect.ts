import { createContext, use, useEffect, useEffectEvent } from 'react';

import type { ScreenId } from '@/core/ia/ia';

type Listener = () => void;

/** 보고 있는 탭을 다시 누른 일을 그 탭의 첫 화면에 알립니다(V104, V127). */
export interface TabReselect {
  readonly notify: (root: ScreenId) => void;
  readonly listen: (root: ScreenId, listener: Listener) => () => void;
}

export function createTabReselect(): TabReselect {
  const listeners = new Map<ScreenId, Set<Listener>>();
  return {
    notify: (root) => {
      listeners.get(root)?.forEach((listener) => {
        listener();
      });
    },
    listen: (root, listener) => {
      const ofRoot = listeners.get(root) ?? new Set();
      listeners.set(root, ofRoot.add(listener));
      return () => {
        ofRoot.delete(listener);
      };
    },
  };
}

export const TabReselectContext = createContext<TabReselect | null>(null);

/** `root` 탭을 다시 누를 때마다 `onReselect`를 부릅니다. 화면이 맨 위나 오늘로 돌아갑니다. */
export function useTabReselect(root: ScreenId, onReselect: Listener): void {
  const reselect = use(TabReselectContext);
  const handle = useEffectEvent(onReselect);
  useEffect(
    () =>
      reselect?.listen(root, () => {
        handle();
      }),
    [reselect, root],
  );
}
