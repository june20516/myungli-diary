import type { TodayContent } from '../application/today-content';

import { luckyItemsOf } from './lucky-items';

import { partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { dayKindName } from '@/core/l10n/saju-labels';
import type { ShareImageProps } from '@/design/components/today/share-image';

/** 공유 이미지의 내용. 비율마다 무엇을 담는지는 `ShareImage`가 정합니다. */
export function shareImageContentOf({
  content: { date, view, names },
  messages,
  language,
  timezone,
}: {
  content: Pick<TodayContent, 'date' | 'view' | 'names'>;
  messages: Messages;
  language: AppLanguage;
  timezone: string;
}): Omit<ShareImageProps, 'variant' | 'onReady'> {
  const { dayKind, fortune, characterReason, cards } = view.response;
  return {
    date: formatDate(language, 'MMMMEEEEd', partsOfDate(date)),
    dayKind,
    dayKindLabel: dayKindName(messages, dayKind),
    sentence: fortune.head.text,
    reason: characterReason.text,
    // 밤 시간은 그림에 담지 않으므로, 어느 밤인지는 상관없습니다(V116).
    items: luckyItemsOf({ cards, names, messages, language, timezone, isBeforeDayStart: false }),
    footer: messages.sharePreviewImageFooter,
  };
}
