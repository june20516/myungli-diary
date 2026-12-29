import { createContext, type ReactNode, use, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** 움직임 대체 규칙(`interaction.json` `fallbacks`)이 읽는 기기 설정. */
export interface MotionPrefs {
  /** 동작 줄이기: 이동, 크기, 흐림을 빼고 투명도만 남깁니다. */
  readonly reduceMotion: boolean;
  /** 투명도 줄이기(iOS): 반투명 탭 바를 불투명 `bg.sheet`로 바꿉니다. */
  readonly reduceTransparency: boolean;
  /** 저사양 기기: 패턴의 `lowEnd` 값대로 흐림을 뺍니다. 기기에서 알 수 없어 평소에는 false입니다. */
  readonly lowEnd: boolean;
}

const MotionPrefsContext = createContext<MotionPrefs>({
  reduceMotion: false,
  reduceTransparency: false,
  lowEnd: false,
});

export const useMotionPrefs = (): MotionPrefs => use(MotionPrefsContext);

/** 기기 설정을 읽어 아래에 줍니다. 앱을 쓰는 중에 설정을 바꿔도 따릅니다. */
export function MotionPrefsProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useAccessibilitySetting(
    'reduceMotionChanged',
    () => AccessibilityInfo.isReduceMotionEnabled(),
    useReducedMotion(),
  );
  const reduceTransparency = useAccessibilitySetting(
    'reduceTransparencyChanged',
    () => AccessibilityInfo.isReduceTransparencyEnabled(),
    false,
  );
  const prefs = useMemo(
    () => ({ reduceMotion, reduceTransparency, lowEnd: false }),
    [reduceMotion, reduceTransparency],
  );
  return <MotionPrefsContext value={prefs}>{children}</MotionPrefsContext>;
}

/** 아래의 설정을 직접 정합니다. Storybook과 시험에서 씁니다. */
export function MotionPrefsOverride({
  prefs,
  children,
}: {
  prefs: Partial<MotionPrefs>;
  children: ReactNode;
}) {
  const inherited = useMotionPrefs();
  return <MotionPrefsContext value={{ ...inherited, ...prefs }}>{children}</MotionPrefsContext>;
}

/** 스크린리더가 아닌 손쉬운 사용 설정 하나. 앱을 쓰는 중에 바꿔도 따릅니다. */
export function useAccessibilitySetting(
  event: 'reduceMotionChanged' | 'reduceTransparencyChanged' | 'boldTextChanged',
  read: () => Promise<boolean>,
  initial: boolean,
): boolean {
  const [enabled, setEnabled] = useState(initial);
  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener(event, setEnabled);
    void read().then((value) => {
      if (active) setEnabled(value);
    });
    return () => {
      active = false;
      subscription.remove();
    };
    // `read`는 부를 때마다 같은 설정을 읽으므로 처음 한 번만 부릅니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);
  return enabled;
}
