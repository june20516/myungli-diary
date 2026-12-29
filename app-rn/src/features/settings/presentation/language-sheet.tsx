import { StyleSheet, View } from 'react-native';

import { languageNames } from '../model/settings-values';

import type { AppLanguage } from '@/core/l10n/messages';
import { LanguageProvider, useMessages } from '@/core/l10n/messages-context';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { AppText } from '@/design/text/app-text';
import { ThemeProvider, useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

const languages = Object.keys(languageNames) as AppLanguage[];

/** 앱의 언어를 고르는 시트(A60). 누르면 바로 닫히고, 지금 언어를 누르면 바꾸지 않습니다. */
export function LanguageSheet({
  current,
  onPick,
}: {
  current: AppLanguage;
  /** 바꿀 언어. 지금 언어를 눌렀으면 undefined입니다. */
  onPick: (language: AppLanguage | undefined) => void;
}) {
  const { settingsLanguageLabel } = useMessages();
  const { scheme } = useTheme();
  return (
    <SheetScrollView>
      <SheetHeading>
        <AppText type="title">{settingsLanguageLabel}</AppText>
      </SheetHeading>
      <View style={styles.body}>
        <SettingsGroup>
          {languages.map((language) => (
            // 이름마다 그 언어의 글꼴로 그립니다. 한국어 글꼴에는 日本語의 글자가 없습니다.
            <LanguageProvider key={language} language={language}>
              <ThemeProvider scheme={scheme}>
                <SettingsRow
                  testID={`settings.language.${language}`}
                  variant="select"
                  label={languageNames[language]}
                  selected={language === current}
                  onPress={() => {
                    onPick(language === current ? undefined : language);
                  }}
                />
              </ThemeProvider>
            </LanguageProvider>
          ))}
        </SettingsGroup>
      </View>
    </SheetScrollView>
  );
}

const styles = StyleSheet.create({ body: { marginTop: space.s12 } });
