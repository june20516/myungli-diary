import { StyleSheet, View } from 'react-native';

import { useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { AppText } from '@/design/text/app-text';
import { space } from '@/design/tokens/gen/tokens';

/** 언어를 바꾼 뒤, 한국 밖에서 태어났으면 출생지를 입력하라고 안내합니다(A60, D29). */
export function BirthplaceNoticeSheet({ onEnter }: { onEnter: () => void }) {
  const messages = useMessages();
  return (
    <View testID="settings.language.birthplace-notice" style={styles.sheet}>
      <SheetScrollView>
        <SheetHeading>
          <AppText type="subtitle">{messages.settingsLanguageBirthplaceNotice}</AppText>
        </SheetHeading>
        <View style={styles.action}>
          <PrimaryButton
            testID="settings.language.birthplace-notice.cta"
            label={messages.settingsLanguageBirthplaceNoticeCta}
            onPress={onEnter}
          />
        </View>
      </SheetScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // 글자가 커서 넘치면 시트 높이에 맞게 줄어 스크롤됩니다.
  sheet: { flexShrink: 1 },
  action: { marginTop: space.s24 },
});
