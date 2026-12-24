import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import type { AppLanguage } from '@/core/l10n/messages';
import { LanguageProvider } from '@/core/l10n/messages-context';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { OffscreenHost } from '@/core/rendering/offscreen-host';
import { FeedbackHost } from '@/design/components/feedback/feedback-host';
import { KeyboardDismissHost } from '@/design/elements/keyboard-dismiss';
import { MotionPrefsProvider } from '@/design/interaction/motion-prefs';
import { BoldTextProvider } from '@/design/text/bold-text';
import { SystemBars } from '@/design/theme/system-bars';
import { ThemeProvider } from '@/design/theme/theme';

/** 모든 화면이 함께 쓰는 것들. 밝기, 글자 크기, 움직임은 기기 설정을 따릅니다. */
export function AppRoot({
  reporter,
  language,
  children,
}: {
  reporter: CrashReporter;
  language: AppLanguage;
  children: ReactNode;
}) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <CrashReporterContext value={reporter}>
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardProvider>
          <LanguageProvider language={language}>
            <BoldTextProvider>
              <ThemeProvider scheme={scheme}>
                <MotionPrefsProvider>
                  <SystemBars />
                  <OffscreenHost>
                    <FeedbackHost>
                      <KeyboardDismissHost>{children}</KeyboardDismissHost>
                    </FeedbackHost>
                  </OffscreenHost>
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
