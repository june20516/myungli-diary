import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { OnboardingDraft } from '../model/onboarding-draft';

import { type AppError, ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { noticeTextOf } from '@/core/api/rendered-text';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import {
  birthCityLabel,
  dayKindName,
  formatBirthClock,
  genderLabel,
} from '@/core/l10n/saju-labels';
import { ButtonPair } from '@/design/components/action/button-pair';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { ShareButton } from '@/design/components/action/share-button';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { ToastAnchor } from '@/design/components/feedback/toast-anchor';
import { SentenceBlock, SentenceSkeleton } from '@/design/components/sentence/sentence-block';
import { DayCharacter, DayCharacterSkeleton } from '@/design/components/today/day-character';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Preview = components['schemas']['Preview'];

/**
 * 첫 풀이(D50): 로그인하기 전에 오늘 풀이의 일부를 한 번 보여 주고 저장(로그인)으로 잇습니다. 받지 못해도 아래
 * 버튼은 그대로입니다.
 *
 * 이 기기에서 이미 봤으면(`preview.used`) 풀이 대신 입력한 정보를 보이고 저장 버튼 하나만 둡니다(D117).
 */
export function PreviewBody({
  state,
  draft,
  isKoreaRegion,
  onRetry,
  onLogin,
  onRestart,
}: {
  state: AsyncState<Preview>;
  /** 풀이를 요청한 입력. 읽기 전이면 null입니다. */
  draft: OnboardingDraft | null;
  isKoreaRegion: boolean;
  onRetry: () => unknown;
  onLogin: () => void;
  onRestart: () => void;
}) {
  const messages = useMessages();
  const { error } = state;
  const isUsed = error instanceof ProblemError && error.code === 'preview.used';
  const save = (
    <PrimaryButton testID="preview.cta.save" label={messages.previewCtaSave} onPress={onLogin} />
  );
  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        {isUsed && draft && !state.isFetching ? (
          <UsedInput draft={draft} isKoreaRegion={isKoreaRegion} />
        ) : (
          <ScreenState
            state={state}
            onRetry={isRetriable(error) ? onRetry : undefined}
            skeleton={<PreviewSkeleton />}
            dataWithNotice={(preview, offlineNotice) => (
              <PreviewFortune preview={preview} offlineNotice={offlineNotice} onLogin={onLogin} />
            )}
          />
        )}
      </View>
      <View style={styles.actions}>
        <ToastAnchor>
          {isUsed ? (
            save
          ) : (
            <ButtonPair
              filled={save}
              quiet={
                <PrimaryButton
                  testID="preview.cta.restart"
                  variant="quiet"
                  label={messages.previewCtaRestart}
                  onPress={onRestart}
                />
              }
            />
          )}
        </ToastAnchor>
      </View>
    </View>
  );
}

/** 같은 입력으로 다시 물어도 답이 같은 오류(이미 봤거나 입력이 틀림)가 아닌지. */
const isRetriable = (error: AppError | Error | null): boolean =>
  !(error instanceof ProblemError) ||
  !/^(preview\.used|request\.inconsistent|(birth|date|name)\..*)$/.test(error.code);

function PreviewFortune({
  preview: { dayKind, fortune, notices },
  offlineNotice,
  onLogin,
}: {
  preview: Preview;
  offlineNotice: ReactNode;
  onLogin: () => void;
}) {
  const messages = useMessages();
  const dialogs = useDialogs();
  const timeUnknown = notices.find(({ code }) => code === 'time_unknown');
  const timeUnknownText = timeUnknown && noticeTextOf(timeUnknown);

  async function askToLogin(): Promise<void> {
    const wantsLogin = await dialogs.ask({
      variant: 'confirm',
      title: messages.previewShareLoginNotice,
      confirm: messages.previewShareLoginNoticeConfirm,
      cancel: messages.previewShareLoginNoticeCancel,
      testID: 'preview.share.login-notice',
    });
    if (wantsLogin) onLogin();
  }
  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      {offlineNotice}
      {timeUnknownText && (
        <NoticeBanner
          testID="preview.time-unknown"
          variant="time-unknown"
          message={timeUnknownText}
        />
      )}
      <View style={styles.fortune}>
        <View testID="preview.character.label">
          <DayCharacter kind={dayKind} label={dayKindName(messages, dayKind)} />
        </View>
        <View style={styles.head}>
          <SentenceBlock variant="card" text={fortune.head.text} slotId="preview.fortune.head" />
        </View>
        {fortune.tag && (
          <View style={styles.tag}>
            <SentenceBlock variant="body" text={fortune.tag.text} slotId="preview.fortune.body" />
          </View>
        )}
        <View style={styles.share}>
          <ShareButton
            variant="soft"
            label={messages.shareLabel}
            onPress={() => void askToLogin()}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const PreviewSkeleton = () => (
  <View style={styles.fortune}>
    <DayCharacterSkeleton />
    <View style={styles.head}>
      <SentenceSkeleton variant="card" index={2} />
    </View>
    <View style={styles.tag}>
      <SentenceSkeleton variant="body" index={4} />
    </View>
  </View>
);

/** 이미 본 기기의 본문: 안내와 입력한 정보(D117 ②). 줄의 순서는 정보 수정과 같습니다. */
function UsedInput({ draft, isKoreaRegion }: { draft: OnboardingDraft; isKoreaRegion: boolean }) {
  const messages = useMessages();
  const language = useLanguage();
  const { colors } = useTheme();
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.used}>
      <AppText testID="preview.used.notice" type="bodyUi" color={colors.textSecondary}>
        {messages.previewUsedNotice}
      </AppText>
      <View testID="preview.used.input">
        <SettingsGroup>
          {inputRows(messages, language, draft, isKoreaRegion).map(({ label, value }) => (
            <SettingsRow key={label} variant="readonly" label={label} value={value} />
          ))}
        </SettingsGroup>
      </View>
    </ScrollView>
  );
}

/** 풀이는 다 받은 입력으로만 요청하므로 값은 늘 있습니다. */
function inputRows(
  messages: Messages,
  language: AppLanguage,
  draft: OnboardingDraft,
  isKoreaRegion: boolean,
): { label: string; value: string }[] {
  const { honorific, calendar, date, isLeapMonth, time, gender } = draft;
  const city = isKoreaRegion ? null : draft.city;

  function birthValue(): string {
    if (!date) return '';
    const isLunar = calendar === 'lunar';
    const values = {
      calendar: isLunar ? messages.calendarLunar : messages.calendarSolar,
      date: formatDate(language, 'yMMMMd', date),
    };
    return isLunar && isLeapMonth
      ? messages.previewUsedInputBirthValueLeap(values)
      : messages.previewUsedInputBirthValue(values);
  }
  return [
    { label: messages.previewUsedInputName, value: honorific?.trim() ?? '' },
    { label: messages.previewUsedInputBirth, value: birthValue() },
    {
      label: messages.previewUsedInputTime,
      value: time?.value ? formatBirthClock(language, time.value) : messages.timeUnknownLabel,
    },
    { label: messages.previewUsedInputGender, value: gender ? genderLabel(messages, gender) : '' },
    {
      label: messages.previewUsedInputBirthplace,
      value: city ? birthCityLabel(city) : messages.profileEditBirthplaceKorea,
    },
  ];
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { paddingHorizontal: space.s20, paddingTop: space.s12, paddingBottom: space.s24 },
  fortune: { paddingHorizontal: space.s20, paddingTop: space.s24, paddingBottom: space.s16 },
  head: { marginTop: space.s16 },
  tag: { marginTop: space.s12 },
  share: { marginTop: space.s24, alignItems: 'flex-start' },
  used: { gap: space.s16, paddingHorizontal: space.s20, paddingTop: space.s24 },
});
