import type { components } from '@/core/api/gen/schema';
import { clockText, formatTime, type TimeParts } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';

type Schemas = components['schemas'];
type NotificationSetting = Schemas['NotificationSetting'];

/** 언어마다 그 언어로 쓴 자기 이름. 번역하지 않는 고유 이름입니다(A64). */
export const languageNames = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
} as const satisfies Record<AppLanguage, string>;

/** 알림을 처음 켤 때 휠이 가리키는 시각. */
export const DEFAULT_NOTIFY_TIME: TimeParts = { hour: 8, minute: 0 };

const MINUTE_STEP = 5;

/** 계약의 `HH:MM`을 휠의 값으로 읽습니다. 분은 5분 아래 칸에 맞추고, 읽을 수 없으면 null입니다. */
export function notifyTimeOf(clock: string | undefined): TimeParts | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock ?? '');
  if (!match) return null;
  const minute = Number(match[2]);
  return { hour: Number(match[1]), minute: minute - (minute % MINUTE_STEP) };
}

export const notificationSettingOf = (isOn: boolean, time: TimeParts): NotificationSetting =>
  isOn ? { status: 'enabled', time: clockText(time) } : { status: 'disabled' };

/** 알림 줄의 값: 켜짐이면 그 언어의 시각, 아니면 "꺼짐"입니다. */
export function notificationLabel(
  messages: Messages,
  language: AppLanguage,
  { status, time }: NotificationSetting,
): string {
  const parts = notifyTimeOf(time);
  return status === 'enabled' && parts ? formatTime(language, parts) : messages.settingsNotifyOff;
}

/**
 * 언어를 바꾼 뒤 출생지를 안내할지(A60, D29). 한국어가 아닌 말로 바꿨고 출생지를 아직 묻지 않았을 때만입니다.
 */
export const offersBirthplaceNotice = (
  language: AppLanguage,
  place: Schemas['Birth']['place'],
): boolean => language !== 'ko' && place.status === 'not_asked';
