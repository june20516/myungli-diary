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

/** 기기 글자 배율을 정합니다. 시험이 끝나면 되돌아갑니다. */
export function setFontScale(fontScale: number): void {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 3, fontScale });
}
