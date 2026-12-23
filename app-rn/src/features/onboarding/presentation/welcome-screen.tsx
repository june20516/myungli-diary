import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMessages } from '@/core/l10n/messages-context';
import { ButtonPair } from '@/design/components/action/button-pair';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 로그아웃 상태의 첫 화면. 앱을 소개하고 온보딩이나 로그인으로 보냅니다. */
export function WelcomeScreen({
  onStart,
  onSignIn,
}: {
  onStart: () => void;
  onSignIn: () => void;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View testID="welcome" style={[styles.fill, { paddingTop: top, paddingBottom: bottom }]}>
      <OnboardingPageLayout
        actions={
          <ButtonPair
            filled={
              <PrimaryButton
                testID="welcome.cta.start"
                label={messages.welcomeCtaStart}
                onPress={onStart}
              />
            }
            quiet={
              <PrimaryButton
                testID="welcome.cta.signin"
                variant="quiet"
                label={messages.welcomeCtaSignin}
                onPress={onSignIn}
              />
            }
          />
        }
      >
        <AppText
          testID="welcome.concept.head"
          type="display"
          color={colors.textPrimary}
          accessibilityRole="header"
        >
          {messages.welcomeConceptHead}
        </AppText>
        <AppText
          testID="welcome.concept.body"
          type="bodyUi"
          color={colors.textSecondary}
          style={styles.body}
        >
          {messages.welcomeConceptBody}
        </AppText>
      </OnboardingPageLayout>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, body: { marginTop: space.s12 } });
