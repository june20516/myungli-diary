import type { components } from '@/core/api/gen/schema';
import { wallTimeIn } from '@/core/clock/timezone';
import { formatTime, formatTime24 } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { expiryDateText } from '@/features/purchase/model/purchase-labels';

/**
 * 근거 시트의 열림 꼬리표 문구(D118 ①). 광고로 열었으면 2시간이라 끝 시각을(D132), 그 밖에는 끝 날짜를 씁니다.
 * 끝을 모르면 null입니다.
 */
export function unlockUntilText(
  { source, expiresAt }: components['schemas']['Insight'],
  options: {
    messages: Messages;
    language: AppLanguage;
    timezone: string;
    /** 기기가 24시간제인지. */
    is24Hour: boolean;
  },
): string | null {
  const { messages, language, timezone, is24Hour } = options;
  if (expiresAt === undefined) return null;
  if (source !== 'rewarded_ad') {
    return messages.evidenceSheetUnlockUntilDate({
      date: expiryDateText(language, expiresAt, timezone),
    });
  }
  const time = wallTimeIn(new Date(expiresAt), timezone);
  return messages.evidenceSheetUnlockUntilTime({
    time: is24Hour ? formatTime24(time, language) : formatTime(language, time),
  });
}
