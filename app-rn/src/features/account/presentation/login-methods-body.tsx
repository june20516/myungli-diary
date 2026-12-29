import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LoginMethods } from '../application/login-methods';

import { useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import {
  ConnectedProviderRow,
  socialButtonSizes,
  SocialLoginButton,
} from '@/design/components/action/social-login-button';
import {
  providerLoginLabel,
  providerName,
  type SocialProvider,
} from '@/design/components/action/social-providers';
import { FailureNotice } from '@/design/components/feedback/failure-notice';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { SkeletonBone } from '@/design/elements/skeleton-bone';
import { ListDivider } from '@/design/elements/surfaces';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { radii, space } from '@/design/tokens/gen/tokens';

/**
 * 로그인 수단(`login-methods`, D85 ③, V39, V44). 연결된 줄을 누르면 떼고, 아니면 붙입니다. 하나뿐인 연결은 뗄 수
 * 없습니다. 다른 계정에 연결된 수단이면 알리기만 하고 합치기로 넘어가지 않습니다.
 */
export function LoginMethodsBody({
  linked,
  providers,
  methods,
  onReload,
  onOpenMerge,
}: {
  linked: AsyncState<SocialProvider[]>;
  /** 줄을 쌓는 순서. 로그인 화면과 같습니다. */
  providers: readonly SocialProvider[];
  methods: Pick<LoginMethods, 'link' | 'unlink'>;
  onReload: () => unknown;
  onOpenMerge: () => void;
}) {
  return (
    <ScreenState
      state={linked}
      onRetry={onReload}
      skeleton={<Skeleton count={providers.length} />}
      data={(connected) => <Content {...{ connected, providers, methods, onOpenMerge }} />}
    />
  );
}

function Content({
  connected,
  providers,
  methods,
  onOpenMerge,
}: {
  connected: readonly SocialProvider[];
  providers: readonly SocialProvider[];
  methods: Pick<LoginMethods, 'link' | 'unlink'>;
  onOpenMerge: () => void;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { busy, failure, link, unlink } = useLinking(methods);
  const isLastOne = connected.length === 1;

  function row(provider: SocialProvider) {
    const testID = `login-methods.${provider}`;
    const isBusy = busy === provider;
    if (!connected.includes(provider)) {
      return (
        <SocialLoginButton
          key={provider}
          {...{ testID, provider }}
          label={providerLoginLabel(messages, provider)}
          loading={isBusy}
          onPress={
            busy === null || isBusy
              ? () => {
                  link(provider);
                }
              : undefined
          }
        />
      );
    }
    return (
      <ConnectedProviderRow
        key={provider}
        {...{ testID, provider }}
        name={providerName(messages, provider)}
        loading={isBusy}
        disabled={busy !== null && !isBusy}
        onPress={
          isLastOne || busy !== null
            ? undefined
            : () => {
                unlink(provider);
              }
        }
      />
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.page, { paddingBottom: space.s24 + bottom }]}
    >
      <Intro />
      {failure !== null && (
        <FailureNotice
          testID="login-methods.error.body"
          text={
            failure === 'link'
              ? messages.loginMethodsErrorBodyLink
              : messages.loginMethodsErrorBodyUnlink
          }
          style={styles.failure}
        />
      )}
      <View style={styles.providers}>{providers.map(row)}</View>
      {isLastOne && (
        <AppText
          testID="login-methods.last.notice"
          type="captionLg"
          color={colors.textSecondary}
          style={styles.lastNotice}
        >
          {messages.loginMethodsLastNotice}
        </AppText>
      )}
      <View testID="login-methods.merge.divider" style={styles.divider}>
        <ListDivider inset={0} />
      </View>
      <PrimaryButton
        testID="login-methods.merge.cta"
        variant="quiet"
        label={messages.loginMethodsMergeCta}
        onPress={busy === null ? onOpenMerge : undefined}
      />
    </ScrollView>
  );
}

/** 한 번에 한 수단만 붙이거나 뗍니다. */
function useLinking(methods: Pick<LoginMethods, 'link' | 'unlink'>) {
  const messages = useMessages();
  const dialogs = useDialogs();
  const runOnce = useSingleOpen();
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [failure, setFailure] = useState<'link' | 'unlink' | null>(null);

  async function link(provider: SocialProvider): Promise<void> {
    setBusy(provider);
    setFailure(null);
    const outcome = await methods.link(provider);
    setBusy(null);
    if (outcome === 'failed') setFailure('link');
    if (outcome === 'inUse') {
      await dialogs.notify({
        body: messages.loginMethodsInUseBody,
        testID: 'login-methods.in-use.body',
        confirm: messages.actionConfirm,
      });
    }
  }

  async function unlink(provider: SocialProvider): Promise<void> {
    const isConfirmed = await dialogs.ask({
      variant: 'destructive',
      title: messages.loginMethodsUnlinkConfirm({ provider: providerName(messages, provider) }),
      body: messages.loginMethodsUnlinkConfirmBody,
      confirm: messages.loginMethodsUnlinkConfirmUnlink,
      cancel: messages.loginMethodsUnlinkConfirmCancel,
      testID: 'login-methods.unlink.confirm',
    });
    if (!isConfirmed) return;
    setBusy(provider);
    setFailure(null);
    const isUnlinked = await methods.unlink(provider);
    setBusy(null);
    if (!isUnlinked) setFailure('unlink');
  }

  return {
    busy,
    failure,
    link: (provider: SocialProvider) => {
      runOnce(() => link(provider));
    },
    unlink: (provider: SocialProvider) => {
      runOnce(() => unlink(provider));
    },
  };
}

function Intro() {
  const { loginMethodsIntroBody } = useMessages();
  const { colors } = useTheme();
  return (
    <AppText
      testID="login-methods.intro.body"
      type="bodyUi"
      color={colors.textSecondary}
      style={styles.intro}
    >
      {loginMethodsIntroBody}
    </AppText>
  );
}

/** 소개는 받는 값이 아니라 그대로 두고, 줄 자리만 숨쉽니다(V66). */
const Skeleton = ({ count }: { count: number }) => (
  <View style={styles.page}>
    <Intro />
    <View style={styles.providers}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonBone
          key={index}
          height={socialButtonSizes.minHeight}
          borderRadius={radii.md}
          index={index}
        />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  page: { paddingHorizontal: space.s20, paddingTop: space.s12 },
  intro: { marginBottom: space.s20 },
  failure: { marginBottom: space.s16 },
  providers: { gap: space.s12 },
  lastNotice: { marginTop: space.s12 },
  divider: { marginTop: space.s32, marginBottom: space.s16 },
});
