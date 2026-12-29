import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';

import type {
  AccountMerge,
  MergeAuthOutcome,
  MergeOutcome,
  MergeState,
} from '../application/account-merge';

import { mergeSajuLine } from './merge-saju-line';
import { MergeSummaryBox, MergeSummarySkeleton } from './merge-summary-box';

import type { components } from '@/core/api/gen/schema';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { SocialLoginButton } from '@/design/components/action/social-login-button';
import {
  providerLoginLabel,
  type SocialProvider,
} from '@/design/components/action/social-providers';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import {
  AccountChoice,
  AccountChoiceSkeleton,
  type AccountKind,
} from '@/design/components/input/account-choice';
import { AppIcon, iconSizeBeside, iconWeightBeside } from '@/design/elements/app-icon';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { AppText } from '@/design/text/app-text';
import { useLineMetrics } from '@/design/text/line-metrics';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

/**
 * 계정 합치기(`account-merge`, D85 ④, V44). 가져올 계정을 인증하고, 남길 프로필을 고른 뒤, 확인을 받아 합칩니다.
 * 두 단계의 제목 자리는 같습니다. 뒤로 가면 그만두는 것이라 따로 버튼이 없습니다.
 */
export function AccountMergeBody({
  merge,
  providers,
  onMerged,
}: {
  merge: AccountMerge;
  providers: readonly SocialProvider[];
  onMerged: () => void;
}) {
  const state = useStore(merge.store);
  const { authenticate, confirmMerge } = useMergeSteps(merge, onMerged);
  if (state.step === 'auth') {
    return <AuthStep {...{ providers }} busy={state.busy} onPick={authenticate} />;
  }
  return (
    <ChooseStep
      state={state}
      onChoose={(kind) => {
        merge.choose(kind);
      }}
      onMerge={confirmMerge}
    />
  );
}

/** 결과를 알리는 것까지 한 번에 하나만 합니다. */
function useMergeSteps(merge: AccountMerge, onMerged: () => void) {
  const messages = useMessages();
  const dialogs = useDialogs();
  const runOnce = useSingleOpen();

  const notify = (body: string, testID: string): Promise<void> =>
    dialogs.notify({ body, testID, confirm: messages.actionConfirm });

  async function tellAuthOutcome(outcome: MergeAuthOutcome): Promise<void> {
    switch (outcome) {
      case 'sameAccount':
        return notify(messages.accountMergeNotOtherBodySelf, 'account-merge.not-other.body');
      case 'noAccount':
        return notify(messages.accountMergeNotOtherBodyNone, 'account-merge.not-other.body');
      case 'failed':
        return notify(messages.accountMergeError, 'account-merge.error');
      case 'done':
      case 'cancelled':
        return undefined;
    }
  }

  async function tellMergeOutcome(outcome: MergeOutcome): Promise<void> {
    switch (outcome) {
      case 'done':
        onMerged();
        return undefined;
      case 'tokenInvalid':
        return notify(messages.errorMergeTokenInvalid, 'account-merge.error');
      case 'failed':
        return notify(messages.accountMergeError, 'account-merge.error');
    }
  }

  async function askAndMerge(): Promise<void> {
    const isConfirmed = await dialogs.ask({
      variant: 'destructive',
      title: messages.accountMergeMergeConfirm,
      confirm: messages.accountMergeMergeConfirmMerge,
      cancel: messages.accountMergeMergeConfirmCancel,
      testID: 'account-merge.merge.confirm',
    });
    if (isConfirmed) await tellMergeOutcome(await merge.merge());
  }

  return {
    authenticate: (provider: SocialProvider) => {
      runOnce(async () => tellAuthOutcome(await merge.authenticate(provider)));
    },
    confirmMerge: () => {
      runOnce(askAndMerge);
    },
  };
}

function AuthStep({
  providers,
  busy,
  onPick,
}: {
  providers: readonly SocialProvider[];
  busy: SocialProvider | null;
  onPick: (provider: SocialProvider) => void;
}) {
  const messages = useMessages();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.auth, { paddingBottom: space.s24 + bottom }]}
    >
      <Heading body={messages.accountMergeAuthBody} testID="account-merge.auth.body" />
      <View style={styles.providers}>
        {providers.map((provider) => (
          <SocialLoginButton
            key={provider}
            testID={`account-merge.${provider}`}
            provider={provider}
            label={providerLoginLabel(messages, provider)}
            loading={busy === provider}
            onPress={
              busy === null || busy === provider
                ? () => {
                    onPick(provider);
                  }
                : undefined
            }
          />
        ))}
      </View>
    </ScrollView>
  );
}

function ChooseStep({
  state,
  onChoose,
  onMerge,
}: {
  state: Exclude<MergeState, { step: 'auth' }>;
  onChoose: (kind: AccountKind) => void;
  onMerge: () => void;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const isMerging = state.step === 'choose' && state.isMerging;
  const canMerge = state.step === 'choose' && state.selected !== null;
  return (
    <OnboardingPageLayout
      isTopAligned
      actions={
        <PrimaryButton
          testID="account-merge.cta.merge"
          label={messages.accountMergeCtaMerge}
          loading={isMerging}
          onPress={canMerge ? onMerge : undefined}
        />
      }
    >
      <Heading body={messages.accountMergeTitleBody} testID="account-merge.title.body" />
      {state.step === 'loading' ? (
        <MergeSummarySkeleton />
      ) : (
        <MergeSummaryBox summary={state.preview.summary} />
      )}
      <AppText
        testID="account-merge.choice.label"
        type="captionMd"
        color={colors.textSecondary}
        style={styles.choiceLabel}
      >
        {messages.accountMergeChoiceLabel}
      </AppText>
      {state.step === 'loading' ? (
        <AccountChoiceSkeleton />
      ) : (
        <Choice
          summary={state.preview.summary}
          selected={state.selected}
          onChoose={isMerging ? undefined : onChoose}
        />
      )}
    </OnboardingPageLayout>
  );
}

function Choice({
  summary,
  selected,
  onChoose,
}: {
  summary: Schemas['MergeSummary'];
  selected: AccountKind | null;
  onChoose: ((kind: AccountKind) => void) | undefined;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const optionOf = (profile: Schemas['MergeProfileSummary']) => ({
    name: profile.honorific ?? '',
    saju: mergeSajuLine(messages, language, profile),
  });
  return (
    <>
      <AccountChoice
        options={{ current: optionOf(summary.current), other: optionOf(summary.other) }}
        selected={selected}
        onSelect={onChoose}
        label={messages.accountMergeChoiceLabel}
      />
      {summary.overlapDays > 0 && <OverlapNotice />}
    </>
  );
}

/** 같은 날의 일기가 겹쳐도 둘 다 남는다는 안내. 경고가 아닙니다. */
function OverlapNotice() {
  const { accountMergeOverlapNotice } = useMessages();
  const { colors, type } = useTheme();
  const { exactHeight } = useLineMetrics({ type: 'captionLg' });
  const { fontSize, fontWeight } = type.captionLg;
  return (
    <View testID="account-merge.overlap.notice" style={styles.overlap}>
      <View style={[styles.overlapIcon, { minHeight: exactHeight }]}>
        <AppIcon
          name="checkCircle"
          size={iconSizeBeside(fontSize)}
          weight={iconWeightBeside(fontWeight)}
          scalesWithText
          color={colors.textSecondary}
        />
      </View>
      <AppText type="captionLg" color={colors.textSecondary} style={styles.overlapText}>
        {accountMergeOverlapNotice}
      </AppText>
    </View>
  );
}

function Heading({ body, testID }: { body: string; testID: string }) {
  const { accountMergeTitleHead } = useMessages();
  const { colors } = useTheme();
  return (
    <>
      <AppText
        testID="account-merge.title.head"
        type="title"
        accessibilityRole="header"
        style={styles.title}
      >
        {accountMergeTitleHead}
      </AppText>
      <AppText testID={testID} type="bodyUi" color={colors.textSecondary} style={styles.body}>
        {body}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  auth: { paddingHorizontal: space.s20 },
  title: { marginTop: space.s12, marginBottom: space.s8 },
  body: { marginBottom: space.s24 },
  providers: { gap: space.s12 },
  choiceLabel: { marginTop: space.s24, marginBottom: space.s8 },
  overlap: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s8, marginTop: space.s16 },
  overlapIcon: { justifyContent: 'center' },
  overlapText: { flex: 1 },
});
