import { birthCityIdOf, type BirthField, type BirthOnScreen } from '../model/birth-edits';

import type { components } from '@/core/api/gen/schema';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { birthCityLabel, formatBirthClock, genderLabel } from '@/core/l10n/saju-labels';

type Birth = components['schemas']['Birth'];

/** 출생 정보 한 항목의 값. 이름을 모르는 도시면 빈 글자입니다. */
export function birthFieldLabel(
  messages: Messages,
  language: AppLanguage,
  field: BirthField,
  { birth, birthCity }: BirthOnScreen,
): string {
  switch (field) {
    case 'date':
      return dateLabel(messages, language, birth);
    case 'time':
      return birth.time.status === 'known' && birth.time.value
        ? formatBirthClock(language, birth.time.value)
        : messages.timeUnknownLabel;
    case 'gender':
      return genderLabel(messages, birth.gender);
    case 'place': {
      const cityId = birthCityIdOf(birth);
      if (cityId === null) return messages.profileEditBirthplaceKorea;
      return birthCity?.id === cityId ? birthCityLabel(birthCity) : '';
    }
  }
}

/** 예: "양력 1990년 5월 15일", "음력 1990년 5월 15일 (윤5월)" */
function dateLabel(messages: Messages, language: AppLanguage, birth: Birth): string {
  const isLunar = birth.calendar === 'lunar';
  const calendar = isLunar ? messages.calendarLunar : messages.calendarSolar;
  const leapMonth = messages.datePickerLeapMonthValue({ month: birth.date.month });
  const leap = isLunar && birth.isLeapMonth ? ` (${leapMonth})` : '';
  return `${calendar} ${formatDate(language, 'yMMMMd', birth.date)}${leap}`;
}
