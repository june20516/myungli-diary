import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { resolveAppLocale } from '@/core/l10n/app-locale';
import { LanguageProvider } from '@/core/l10n/messages-context';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { FeedbackHost } from '@/design/components/feedback/feedback-host';
import { KeyboardDismissHost } from '@/design/elements/keyboard-dismiss';
import { MotionPrefsProvider } from '@/design/interaction/motion-prefs';
import { BoldTextProvider } from '@/design/text/bold-text';
import { ThemeProvider } from '@/design/theme/theme';

/** 모든 화면이 함께 쓰는 것들. 밝기, 언어, 글자 크기, 움직임은 기기 설정을 따릅니다. */
export function AppRoot({
  reporter,
  children,
}: {
  /** 없으면(개발용 시나리오) 오류를 보고하지 않습니다. */
  reporter: CrashReporter | null;
  children: ReactNode;
}) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { language } = resolveAppLocale(getLocales()[0], null);
  return (
    <CrashReporterContext value={reporter}>
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardProvider>
          <LanguageProvider language={language}>
            <BoldTextProvider>
              <ThemeProvider scheme={scheme}>
                <MotionPrefsProvider>
                  <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
                  <FeedbackHost>
                    <KeyboardDismissHost>{children}</KeyboardDismissHost>
                  </FeedbackHost>
                </MotionPrefsProvider>
              </ThemeProvider>
            </BoldTextProvider>
          </LanguageProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </CrashReporterContext>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
