import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { useMessages } from '@/core/l10n/messages-context';
import { hideNativeSplash } from '@/core/platform/native-splash';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 앱을 시작하지 못했을 때(기기 DB를 열지 못함 등)의 안내. 다시 켜는 것 말고는 할 일이 없습니다. */
export function StartFailure() {
  const { colors } = useTheme();
  const { bootstrapFailed } = useMessages();
  useEffect(() => {
    void hideNativeSplash();
  }, []);
  return (
    <View style={[styles.fill, { backgroundColor: colors.bgBase }]}>
      <AppText type="bodyUi" color={colors.textPrimary} style={styles.text}>
        {bootstrapFailed}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.s32 },
  text: { textAlign: 'center' },
});
