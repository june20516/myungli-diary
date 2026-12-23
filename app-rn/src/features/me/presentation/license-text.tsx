import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/text/app-text';
import { space } from '@/design/tokens/gen/tokens';

/** 라이선스 전문. 줄바꿈은 원문대로입니다. */
export function LicenseText({ text }: { text: string }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.page, { paddingBottom: space.s24 + bottom }]}
    >
      <AppText type="captionMd">{text}</AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: space.s20, paddingTop: space.s8 },
});
