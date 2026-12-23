import { act } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Dimensions, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import type { AppLanguage } from '@/core/l10n/messages';
import { LanguageProvider } from '@/core/l10n/messages-context';
import { type MotionPrefs, MotionPrefsOverride } from '@/design/interaction/motion-prefs';
import { type ColorScheme, ThemeProvider } from '@/design/theme/theme';

/** 디자인 컴포넌트가 읽는 언어, 테마, 움직임 설정을 줍니다. */
export function DesignHarness({
  language = 'ko',
  scheme = 'light',
  prefs = {},
  children,
}: {
  language?: AppLanguage;
  scheme?: ColorScheme;
  prefs?: Partial<MotionPrefs>;
  children: ReactNode;
}) {
  return (
    <LanguageProvider language={language}>
      <ThemeProvider scheme={scheme}>
        <MotionPrefsOverride prefs={prefs}>{children}</MotionPrefsOverride>
      </ThemeProvider>
    </LanguageProvider>
  );
}

/** 컴포넌트가 받은 스타일을 한 겹으로 폅니다. */
export const flatStyle = (element: { props: Record<string, unknown> }): ViewStyle =>
  StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) ?? {};

/** 움직이는 스타일의 지금 값. reanimated가 시험에서만 넣어 주는 자리에서 읽습니다. */
export const animatedStyle = (element: { props: Record<string, unknown> }): ViewStyle => ({
  ...flatStyle(element),
  ...(element.props.jestAnimatedStyle as { value: ViewStyle } | undefined)?.value,
});

/** 기기 글자 배율을 정합니다. 시험이 끝나면 되돌아갑니다. */
export function setFontScale(fontScale: number): void {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 3, fontScale });
}

/** 한 번에 넘기는 시간. 화면 갱신은 묶음이 끝날 때 반영되므로, 이어지는 움직임이 시작되게 잘게 넘깁니다. */
const TIME_STEP = 50;

/** 가짜 시계를 `duration`만큼 넘깁니다. 그 사이에 바뀐 상태와 이어지는 움직임도 함께 진행됩니다. */
export async function advanceTime(duration: number): Promise<void> {
  for (let rest = duration; rest >= 0; rest -= TIME_STEP) {
    const step = Math.min(rest, TIME_STEP);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(step);
    });
    if (step === 0) return;
  }
}

/** 움직임을 보지 않는 긴 기다림. 한 번에 넘긴 뒤, 그때 시작된 움직임만 잘게 끝냅니다. */
export async function skipTime(duration: number): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(duration);
  });
  await advanceTime(500);
}
