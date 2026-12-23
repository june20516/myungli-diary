import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import type { DayCellData, DayLuck } from '@/design/components/calendar/day-cell';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

/** 절기 이름의 용어 사전 범주. */
const SOLAR_TERM_CATEGORY = 'solar_term';

const lucks: Readonly<Record<Schemas['LuckLevel'], DayLuck>> = {
  very_good: 'great',
  good: 'good',
  neutral: 'neutral',
  caution: 'caution',
};

/**
 * 달력 칸에 그릴 값(A39, A40).
 *
 * 음력 자리에는 절기 이름, 초하루는 `월.1`(윤달이면 표지를 붙임), 그 밖에는 일만 씁니다. 읽는 글은 날짜, 음력이나 절기,
 * 길흉, 일기, 일정, 오늘 순서이고 해당하는 것만 넣습니다. 길흉은 범례와 같은 이름입니다(V84).
 */
export function dayCellDataOf(
  day: Schemas['CalendarDay'],
  options: {
    messages: Messages;
    language: AppLanguage;
    /** 아직 받지 못했으면 null입니다. 절기도 음력으로 씁니다. */
    glossary: GlossaryNames | null;
    hasDiary?: boolean;
    eventCount?: number;
    isToday?: boolean;
  },
): DayCellData {
  const { messages, language, glossary, hasDiary = false, eventCount = 0, isToday } = options;
  const { lunar, solarTerm } = day;
  const date = day.date as CalendarDate;
  const termName = (solarTerm && glossary?.valueName(SOLAR_TERM_CATEGORY, solarTerm.kind)) ?? null;
  const lunarLabels = [
    messages.dayCellLunar({ month: lunar.month, day: lunar.day }),
    lunar.isLeapMonth && messages.dayCellLeapMonth,
  ];

  const label = [
    formatDate(language, 'MMMMEEEEd', partsOfDate(date)),
    ...(termName === null ? lunarLabels : [termName]),
    luckName(messages, day.luckLevel),
    hasDiary && messages.dayCellDiaryWritten,
    eventCount > 0 && messages.dayCellEventCount({ count: eventCount }),
    isToday && messages.dayCellToday,
  ]
    .filter(Boolean)
    .join(messages.a11yListSeparator);

  return {
    date,
    label,
    luck: lucks[day.luckLevel],
    lunar: termName ?? lunarText(messages, lunar),
    isSolarTerm: termName !== null,
    hasDiary,
    hasEvent: eventCount > 0,
  };
}

function lunarText(messages: Messages, { month, day, isLeapMonth }: Schemas['LunarDate']): string {
  if (day !== 1) return String(day);
  return isLeapMonth ? messages.dayCellLeapNewMoon({ month }) : `${String(month)}.1`;
}

function luckName(messages: Messages, level: Schemas['LuckLevel']): string {
  const names: Record<Schemas['LuckLevel'], string> = {
    very_good: messages.calendarLegendBodyVeryGood,
    good: messages.calendarLegendBodyGood,
    neutral: messages.calendarLegendBodyNeutral,
    caution: messages.calendarLegendBodyCaution,
  };
  return names[level];
}
