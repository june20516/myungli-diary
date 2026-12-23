import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutRectangle } from 'react-native';

import type { ViewHandle } from '../interaction/ink-pressable';

export type InlineFrames = Readonly<Record<string, LayoutRectangle>>;

/**
 * 안의 요소들이 둘러싼 상자의 어디에 어떤 크기로 놓였는지 잽니다. 글 안 요소 위에 누르는 자리를 겹치거나, 글자
 * 폭에 따라 배치를 바꿀 때 씁니다. RN은 글 안 요소에 `onLayout`을 보내지 않으므로, 상자의 배치가 바뀌거나 다시
 * 그려질 때마다 잽니다. 잰 값은 화면에 보이기 전에 반영됩니다.
 */
export function useInlineFrames(): {
  frames: InlineFrames;
  /** 둘러싼 상자에 답니다. 재는 요소들의 조상이어야 합니다(형제를 기준으로 하면 RN이 값을 주지 않습니다). */
  box: { ref: (view: ViewHandle | null) => void; onLayout: () => void };
  /** 글 안 요소에 다는 ref를 만듭니다. */
  inlineRef: (key: string) => (view: ViewHandle | null) => void;
} {
  const container = useRef<ViewHandle | null>(null);
  const items = useRef(new Map<string, ViewHandle>());
  const [frames, setFrames] = useState<InlineFrames>({});

  const measure = useCallback(() => {
    if (!container.current) return;
    for (const [key, item] of items.current) {
      item.measureLayout(container.current, (x, y, width, height) => {
        setFrames((current) =>
          isSame(current[key], { x, y, width, height })
            ? current
            : { ...current, [key]: { x, y, width, height } },
        );
      });
    }
  }, []);
  useLayoutEffect(measure);

  const setContainer = useCallback((view: ViewHandle | null) => {
    container.current = view;
  }, []);
  const inlineRef = useCallback(
    (key: string) => (view: ViewHandle | null) => {
      if (view) items.current.set(key, view);
      else items.current.delete(key);
    },
    [],
  );
  return { frames, box: { ref: setContainer, onLayout: measure }, inlineRef };
}

const isSame = (a: LayoutRectangle | undefined, b: LayoutRectangle): boolean =>
  a?.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
