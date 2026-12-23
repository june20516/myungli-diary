import { use, useEffect, useEffectEvent, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import type { NotifySaveOutcome } from '../application/settings-service';
import { DEFAULT_NOTIFY_TIME, notificationSettingOf, notifyTimeOf } from '../model/settings-values';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { TimeParts } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { reportError } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { openNotificationSettings } from '@/core/platform/notification-settings';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { useToast } from '@/design/components/feedback/toast';
import { useLastDefined } from '@/design/components/feedback/use-last-defined';
import { SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { TimePicker, timePicker } from '@/design/components/input/time-picker';
import { hiddenFromReader } from '@/design/elements/hidden-from-reader';
import { useMotionPrefs } from '@/design/interaction/motion-prefs';
import { AppText } from '@/design/text/app-text';
import { motion, space } from '@/design/tokens/gen/tokens';

type NotificationSetting = components['schemas']['NotificationSetting'];

/** 켜지 못한 까닭(D157 ⑥). `denied`는 기기 설정에서 알림이 꺼짐, `failed`는 등록이나 저장 실패입니다. */
type Obstacle = 'denied' | 'failed';

/**
 * 이 기기의 아침 알림을 켜고 끄고 시각을 고르는 시트(A59).
 *
 * 켜지 못하면 까닭과 다음 행동을 시트 안에 보입니다(V150). 기기 설정에서 허용하고 돌아오면 이어서 저장합니다.
 */
export function NotifyTimeSheet({
  initial,
  onSave,
  hasPermission,
  onClose,
}: {
  initial: NotificationSetting;
  onSave: (setting: NotificationSetting) => Promise<NotifySaveOutcome>;
  hasPermission: () => Promise<boolean>;
  onClose: () => void;
}) {
  const messages = useMessages();
  const showToast = useToast();
  const reporter = use(CrashReporterContext);
  const wasOn = initial.status === 'enabled';
  const [isOn, setIsOn] = useState(wasOn);
  const [time, setTime] = useState(() => notifyTimeOf(initial.time) ?? DEFAULT_NOTIFY_TIME);
  const [isSaving, setIsSaving] = useState(false);
  const [obstacle, setObstacle] = useState<Obstacle | null>(null);

  const setting = notificationSettingOf(isOn, time);
  const isChanged = isOn !== wasOn || (isOn && setting.time !== initial.time);

  function fail(error: AppError): void {
    if (isOn && !wasOn) setObstacle('failed');
    else showToast(errorMessage(messages, error));
  }

  async function save(): Promise<void> {
    if (!isChanged) {
      onClose();
      return;
    }
    setObstacle(null);
    setIsSaving(true);
    try {
      const outcome = await onSave(setting);
      if (outcome === 'saved') onClose();
      else setObstacle(outcome === 'permissionDenied' ? 'denied' : 'failed');
    } catch (error) {
      fail(appErrorOf(error));
    } finally {
      setIsSaving(false);
    }
  }

  const saveIfAllowed = useEffectEvent(async () => {
    if (obstacle === 'denied' && (await hasPermission())) await save();
  });
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void saveIfAllowed();
    });
    return () => {
      subscription.remove();
    };
  }, []);

  async function openSettings(): Promise<void> {
    try {
      await openNotificationSettings();
    } catch (error) {
      // 열지 못해도 배너가 기기 설정에서 허용하라고 알립니다.
      if (reporter) reportError(reporter, error);
    }
  }

  const actionLabels = {
    none: messages.onboardingSave,
    denied: messages.settingsNotifyDeniedCta,
    failed: messages.settingsNotifyRegisterFailedCta,
  };
  return (
    <View style={styles.sheet}>
      <SheetScrollView>
        <SheetHeading>
          <AppText type="title">{messages.settingsNotifyLabel}</AppText>
        </SheetHeading>
        <View style={styles.body}>
          <ObstacleBanner obstacle={obstacle} />
          <SettingsGroup>
            <SettingsRow
              testID="settings.notify.toggle"
              variant="toggle"
              label={messages.notifyAskBarTitle}
              toggled={isOn}
              onToggle={
                isSaving
                  ? undefined
                  : (next) => {
                      setIsOn(next);
                      if (!next) setObstacle(null);
                    }
              }
            />
          </SettingsGroup>
          <Wheels value={time} onChange={setTime} isOn={isOn} isEnabled={isOn && !isSaving} />
        </View>
      </SheetScrollView>
      <PrimaryButton
        testID={obstacle === 'denied' ? 'settings.notify.denied.cta' : 'settings.notify.save'}
        label={actionLabels[obstacle ?? 'none']}
        loading={isSaving}
        onPress={() => void (obstacle === 'denied' ? openSettings() : save())}
      />
    </View>
  );
}

function ObstacleBanner({ obstacle }: { obstacle: Obstacle | null }) {
  const messages = useMessages();
  // 배너가 사라지는 동안에는 마지막 모습을 지킵니다.
  const shown = useLastDefined(obstacle ?? undefined) ?? 'denied';
  const isDenied = shown === 'denied';
  return (
    <NoticeBanner
      variant={isDenied ? 'notify-denied' : 'error'}
      message={isDenied ? messages.settingsNotifyDeniedBody : messages.settingsNotifyRegisterFailed}
      testID={isDenied ? 'settings.notify.denied.body' : 'settings.notify.register-failed'}
      present={obstacle !== null}
      inSheet
    />
  );
}

/** 꺼져 있으면 흐리고 돌릴 수 없습니다. */
function Wheels({
  value,
  onChange,
  isOn,
  isEnabled,
}: {
  value: TimeParts;
  onChange: (value: TimeParts) => void;
  isOn: boolean;
  isEnabled: boolean;
}) {
  const { reduceMotion } = useMotionPrefs();
  return (
    <Animated.View
      testID="settings.notify.wheels"
      pointerEvents={isEnabled ? 'auto' : 'none'}
      {...(!isOn && hiddenFromReader)}
      style={{
        opacity: isOn ? 1 : timePicker.unknown.opacity,
        transitionProperty: 'opacity',
        transitionDuration: reduceMotion ? 0 : motion.short,
        transitionTimingFunction: cubicBezier(...motion.seep),
      }}
    >
      <TimePicker value={value} onChange={onChange} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // 글자가 커져 시트를 넘으면 위쪽만 스크롤하고 버튼은 아래에 남습니다.
  sheet: { flexShrink: 1, gap: space.s20 },
  body: { marginTop: space.s12 },
});
