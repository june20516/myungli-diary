import type { Decorator, Preview } from '@storybook/react-native';
import { getLocales } from 'expo-localization';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { supportedLanguageOf } from '@/core/l10n/app-locale';
import { LanguageProvider } from '@/core/l10n/messages-context';
import { FeedbackHost } from '@/design/components/feedback/feedback-host';
import { SheetHost } from '@/design/components/frame/sheet-host';
import { KeyboardDismissHost } from '@/design/elements/keyboard-dismiss';
import { MotionPrefsProvider } from '@/design/interaction/motion-prefs';
import { BoldTextProvider } from '@/design/text/bold-text';
import { SystemBars } from '@/design/theme/system-bars';
import { ThemeProvider, useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 앱 뿌리와 같은 환경. 밝기, 언어, 글자 크기, 움직임은 기기 설정을 따릅니다. */
export function Catalog({ children }: { children: ReactNode }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <KeyboardProvider>
          <LanguageProvider language={supportedLanguageOf(getLocales()[0].languageCode)}>
            <BoldTextProvider>
              <ThemeProvider scheme={scheme}>
                <SystemBars />
                <MotionPrefsProvider>
                  <FeedbackHost>
                    <SheetHost>
                      <KeyboardDismissHost>
                        <Stage>{children}</Stage>
                      </KeyboardDismissHost>
                    </SheetHost>
                  </FeedbackHost>
                </MotionPrefsProvider>
              </ThemeProvider>
            </BoldTextProvider>
          </LanguageProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Stage({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaInsetsContext value={useStageInsets()}>
      <View style={[styles.stage, { backgroundColor: colors.bgBase }]}>{children}</View>
    </SafeAreaInsetsContext>
  );
}

/**
 * Android의 기준 그림(API 34)은 내비게이션 바 위에서 끝나는 앱에서 찍어 아래 안전 영역이 없습니다. 무대만 그렇게
 * 맞추고, 화면 끝에 붙는 시트와 토스트는 기기의 값을 씁니다.
 */
function useStageInsets() {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? { ...insets, bottom: 0 } : insets;
}

const inCatalog: Decorator = (Story) => (
  <Catalog>
    <Story />
  </Catalog>
);

const preview: Preview = { decorators: [inCatalog] };

export default preview;

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'flex-start', padding: space.s20 },
});
