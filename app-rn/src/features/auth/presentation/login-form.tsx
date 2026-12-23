import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LoginFailure } from '../application/login';
import { AppleWebFailed, type AppleWebFailureReason } from '../model/apple-web-return';
import { SocialSignInCancelled } from '../model/social-sdks';

import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { SocialLoginButton } from '@/design/components/action/social-login-button';
import {
  providerLoginLabel,
  type SocialProvider,
} from '@/design/components/action/social-providers';
import { FailureNotice } from '@/design/components/feedback/failure-notice';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 소셜 로그인(D55, D82 ①). 성공하면 진입 갈래가 다음 화면을 엽니다. */
export function LoginForm({
  providers,
  onSignIn,
}: {
  /** 버튼을 쌓는 순서. */
  providers: readonly SocialProvider[];
  /** 성공하면 null, 아니면 이유를 돌려줍니다. `notifyDiscard`는 받아 둔 입력을 쓰지 않는다고 알립니다. */
  onSignIn: (
    provider: SocialProvider,
    notifyDiscard: () => Promise<void>,
  ) => Promise<LoginFailure | null>;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const notifyDiscard = useDiscardNotice();
  const isRunning = useRef(false);
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [failure, setFailure] = useState<LoginFailure | null>(null);

  async function signIn(provider: SocialProvider): Promise<void> {
    if (isRunning.current) return;
    isRunning.current = true;
    setBusy(provider);
    setFailure(null);
    setFailure(await onSignIn(provider, notifyDiscard));
    setBusy(null);
    isRunning.current = false;
  }

  return (
    <OnboardingPageLayout
      actions={
        <>
          {failure && (
            <FailureNotice
              testID="login.error.body"
              text={failureText(messages, failure)}
              style={styles.failure}
            />
          )}
          <View style={styles.providers}>
            {providers.map((provider) => (
              <SocialLoginButton
                key={provider}
                testID={`login.${provider}`}
                provider={provider}
                label={providerLoginLabel(messages, provider)}
                loading={busy === provider}
                onPress={
                  busy === null || busy === provider ? () => void signIn(provider) : undefined
                }
              />
            ))}
          </View>
        </>
      }
    >
      <AppText
        testID="login.title.head"
        type="title"
        color={colors.textPrimary}
        accessibilityRole="header"
      >
        {messages.loginTitleHead}
      </AppText>
      <AppText
        testID="login.title.body"
        type="bodyUi"
        color={colors.textSecondary}
        style={styles.body}
      >
        {messages.loginTitleBody}
      </AppText>
    </OnboardingPageLayout>
  );
}

/** 프로필이 있는 계정이라 방금 받은 입력을 쓰지 않는다는 안내. 화면이 닫혔으면 띄우지 않습니다. */
function useDiscardNotice(): () => Promise<void> {
  const { loginDiscardNotice, actionConfirm } = useMessages();
  const dialogs = useDialogs();
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  return async () => {
    if (!isOpen.current) return;
    await dialogs.notify({
      body: loginDiscardNotice,
      testID: 'login.discard.notice',
      confirm: actionConfirm,
    });
  };
}

function failureText(messages: Messages, failure: LoginFailure): string {
  if (failure instanceof SocialSignInCancelled) return messages.loginCancelled;
  if (failure instanceof AppleWebFailed) return appleWebText(messages, failure.reason);
  return errorMessage(messages, failure);
}

function appleWebText(messages: Messages, reason: AppleWebFailureReason): string {
  switch (reason) {
    case 'stateMismatch':
      return messages.appleWebErrorStateMismatch;
    case 'userCancelled':
      return messages.appleWebErrorCancelled;
    case 'providerUnavailable':
      return messages.errorAuthProviderUnavailable;
    case 'tokenInvalid':
      return messages.errorAuthProviderTokenInvalid;
    case 'invalidRequest':
    case 'serverError':
    case 'unknown':
      return messages.appleWebErrorOther;
  }
}

const styles = StyleSheet.create({
  body: { marginTop: space.s12 },
  failure: { marginBottom: space.s16 },
  providers: { gap: space.s12 },
});
