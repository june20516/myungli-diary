import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppLanguage } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import type { BannerAdProps } from '@/core/platform/ads';
import { AppIcon } from '@/design/elements/app-icon';
import { InkPressable } from '@/design/interaction/ink-pressable';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 모의 배너의 높이. 실제 광고의 높이는 기기마다 다르지만(50~90) SDK가 받기 전에는 알려 주지 않습니다. */
export const MOCK_BANNER_HEIGHT = 60;
/** 모의 보상형 광고를 끝까지 보는 시간. */
export const MOCK_REWARDED_SECONDS = 15;

const CLOSE_TARGET = 48;

/** staging에서만 보이는 글자라 번역 원고(ARB)에 두지 않습니다(D101 ③). */
const mockAdLabels: Record<AppLanguage, string> = {
  ko: '모의 광고',
  ja: 'モック広告',
  en: 'Mock ad',
};

export function MockBanner({ width, onLoad }: Pick<BannerAdProps, 'width' | 'onLoad'>) {
  const { colors } = useTheme();
  const label = mockAdLabels[useLanguage()];
  useEffect(() => {
    onLoad(MOCK_BANNER_HEIGHT);
    // 처음 한 번만 알립니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View
      testID="mock-banner"
      accessible
      accessibilityLabel={label}
      style={[styles.banner, { width, backgroundColor: colors.chipBg }]}
    >
      <AppText type="captionMd" color={colors.textSecondary}>
        {label}
      </AppText>
    </View>
  );
}

/** 전체 화면 모의 광고. 정한 시간이 지난 뒤 닫아야 보상을 받습니다. */
export function MockRewardedAd({ onClose }: { onClose: (isEarned: boolean) => void }) {
  const { colors } = useTheme();
  const { sheetDismiss } = useMessages();
  const { top } = useSafeAreaInsets();
  const label = mockAdLabels[useLanguage()];
  const [remaining, setRemaining] = useState(MOCK_REWARDED_SECONDS);
  const isEarned = remaining === 0;
  const close = () => {
    onClose(isEarned);
  };

  useEffect(() => {
    if (isEarned) return;
    const timer = setTimeout(() => {
      setRemaining(remaining - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [remaining, isEarned]);

  return (
    <Modal onRequestClose={close}>
      <View style={[styles.page, { backgroundColor: colors.actionPrimary }]}>
        <AppText type="title" color={colors.actionOnPrimary}>
          {label}
        </AppText>
        <AppText
          testID="mock-rewarded.remaining"
          type="numericTable"
          color={colors.actionOnPrimary}
        >
          {isEarned ? '✓' : String(remaining)}
        </AppText>
        <InkPressable
          testID="mock-rewarded.close"
          accessibilityLabel={sheetDismiss}
          onPress={close}
          borderRadius={CLOSE_TARGET / 2}
          style={[styles.close, { top: top + space.s8 }]}
        >
          <AppIcon name="x" color={colors.actionOnPrimary} />
        </InkPressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  banner: { height: MOCK_BANNER_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s12 },
  close: {
    position: 'absolute',
    right: space.s8,
    width: CLOSE_TARGET,
    height: CLOSE_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
