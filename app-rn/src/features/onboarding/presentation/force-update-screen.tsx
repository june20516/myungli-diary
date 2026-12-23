import { use, useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMessages } from '@/core/l10n/messages-context';
import { reportError } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { openStore } from '@/core/platform/store-launcher';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { useToast } from '@/design/components/feedback/toast';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 업데이트해야 쓸 수 있다는 안내. 스토어로 가는 버튼뿐이고, 뒤로 가기로도 벗어나지 못합니다. */
export function ForceUpdateScreen({
  isForConsent,
}: {
  /** 버전이 낮아서가 아니라, 이 버전이 모르는 필수 동의가 있어서인지(W45). */
  isForConsent: boolean;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const update = useOpenStore();
  useBlockedBack();

  return (
    <View testID="force-update" style={[styles.fill, { paddingTop: top, paddingBottom: bottom }]}>
      <OnboardingPageLayout
        actions={
          <PrimaryButton
            testID="force-update.cta.store"
            label={messages.forceUpdateCtaStore}
            onPress={() => void update()}
          />
        }
      >
        <AppText
          testID="force-update.notice.head"
          type="title"
          color={colors.textPrimary}
          accessibilityRole="header"
        >
          {messages.forceUpdateNoticeHead}
        </AppText>
        <AppText
          testID="force-update.notice.body"
          type="bodyUi"
          color={colors.textSecondary}
          style={styles.body}
        >
          {isForConsent ? messages.forceUpdateNoticeBodyConsent : messages.forceUpdateNoticeBody}
        </AppText>
      </OnboardingPageLayout>
    </View>
  );
}

/** 스토어를 엽니다. 다른 출구가 없는 화면이라, 열지 못하면 알려서 다시 누르게 합니다. */
function useOpenStore(): () => Promise<void> {
  const reporter = use(CrashReporterContext);
  const { errorUnexpected } = useMessages();
  const showToast = useToast();
  return async () => {
    try {
      await openStore();
    } catch (error) {
      if (reporter) reportError(reporter, error);
      showToast(errorUnexpected);
    }
  };
}

function useBlockedBack(): void {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      subscription.remove();
    };
  }, []);
}

const styles = StyleSheet.create({ fill: { flex: 1 }, body: { marginTop: space.s12 } });
