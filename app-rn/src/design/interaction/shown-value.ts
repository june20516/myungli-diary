import { useEffect, useState } from 'react';

import { patterns } from './patterns';
import { useSurfaceActive } from './surface-active';

/**
 * 화면이 가려진 동안에는 마지막으로 보이던 값을 돌려주고, 다시 다 드러난 뒤에 새 값으로 바꿉니다. 바뀌는 순간의
 * 움직임을 사용자가 보게 합니다. 아직 보인 값이 없거나 `subject`가 바뀌면 바로 새 값입니다.
 */
export function useShownValue<T>(subject: string, value: T | undefined): T | undefined {
  const isRevealed = useIsRevealed();
  const [last, setLast] = useState({ subject, value });
  const isHeld = !isRevealed && last.subject === subject && last.value !== undefined;
  if (isHeld) return last.value;
  if (last.subject !== subject || last.value !== value) setLast({ subject, value });
  return value;
}

/** 위에 있던 화면이 다 물러났는지. 드러나는 화면은 전환이 끝나는 때를 따로 듣지 못해 전환 시간만큼 기다립니다. */
function useIsRevealed(): boolean {
  const isActive = useSurfaceActive();
  const [isRevealed, setIsRevealed] = useState(isActive);
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => {
      setIsRevealed(true);
    }, patterns.pagePush.duration);
    return () => {
      clearTimeout(timer);
      setIsRevealed(false);
    };
  }, [isActive]);
  return isActive && isRevealed;
}
