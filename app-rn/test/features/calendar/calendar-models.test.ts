import { calendarFixture, glossaryFixture } from '../../support/account-data';

import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';
import { dayCellDataOf } from '@/features/calendar/application/day-cell-data';
import {
  SCORE_ITEM_CATEGORY,
  scoreItemTermId,
  scoreRules,
} from '@/features/calendar/model/score-rules';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';

type CalendarDay = components['schemas']['CalendarDay'];

const { ko } = messagesByLanguage;
const names = new GlossaryNames(glossaryFixture());
const { days } = calendarFixture('2026-10');

function dayOf(date: string, lunar?: Partial<CalendarDay['lunar']>): CalendarDay {
  const day = days.find((candidate) => candidate.date === date);
  if (!day) throw new Error(`fixture에 없는 날입니다: ${date}`);
  return { ...day, lunar: { ...day.lunar, ...lunar } };
}

const cellOf = (day: CalendarDay, marks: Partial<Parameters<typeof dayCellDataOf>[1]> = {}) =>
  dayCellDataOf(day, { messages: ko, language: 'ko', glossary: names, ...marks });

describe('달력 칸(A39, A40)', () => {
  test('음력은 일만, 초하루는 월과 함께 씁니다', () => {
    expect(cellOf(dayOf('2026-10-13'))).toMatchObject({ lunar: '3', isSolarTerm: false });
    expect(cellOf(dayOf('2026-10-11'))).toMatchObject({ lunar: '9.1', isSolarTerm: false });
  });

  test('절기는 이름을 쓰고, 초하루와 겹쳐도 절기가 앞섭니다', () => {
    const solarTerm = { lunar: '한로', isSolarTerm: true };
    expect(cellOf(dayOf('2026-10-08'))).toMatchObject(solarTerm);
    expect(cellOf(dayOf('2026-10-08', { month: 9, day: 1 }))).toMatchObject(solarTerm);
    expect(cellOf(dayOf('2026-10-23')).label).toBe('10월 23일 금요일, 상강, 무난한 날');
  });

  test('사전이 없으면 절기도 음력으로 씁니다', () => {
    const cell = cellOf(dayOf('2026-10-08'), { glossary: null });
    expect(cell).toMatchObject({ lunar: '28', isSolarTerm: false });
    expect(cell.label).toContain('음력 8월 28일');
  });

  test('윤달은 초하루에 표지를 붙이고, 읽는 글에는 늘 넣습니다(V38)', () => {
    expect(cellOf(dayOf('2026-10-11', { month: 6, day: 1, isLeapMonth: true }))).toMatchObject({
      lunar: '윤6.1',
      label: '10월 11일 일요일, 음력 6월 1일, 윤달, 무난한 날',
    });
    expect(cellOf(dayOf('2026-10-11', { month: 6, day: 5, isLeapMonth: true }))).toMatchObject({
      lunar: '5',
      label: '10월 11일 일요일, 음력 6월 5일, 윤달, 무난한 날',
    });
  });

  test('읽는 글은 날짜, 음력, 길흉, 일기, 일정, 오늘 순서이고 해당하는 것만 넣습니다', () => {
    const day = dayOf('2026-10-13');
    expect(cellOf(day)).toMatchObject({
      date: '2026-10-13',
      luck: 'good',
      hasDiary: false,
      hasEvent: false,
      label: '10월 13일 화요일, 음력 9월 3일, 잘 풀리는 날',
    });
    expect(cellOf(day, { hasDiary: true, eventCount: 3, isToday: true })).toMatchObject({
      hasDiary: true,
      hasEvent: true,
      label: '10월 13일 화요일, 음력 9월 3일, 잘 풀리는 날, 일기 있음, 일정 3개, 오늘',
    });
  });

  test.each([
    ['very_good', 'great', ko.calendarLegendBodyVeryGood],
    ['good', 'good', ko.calendarLegendBodyGood],
    ['neutral', 'neutral', ko.calendarLegendBodyNeutral],
    ['caution', 'caution', ko.calendarLegendBodyCaution],
  ] as const)('길흉은 범례와 같은 이름입니다(V84): %s', (luckLevel, luck, name) => {
    const cell = cellOf({ ...dayOf('2026-10-13'), luckLevel });
    expect(cell.luck).toBe(luck);
    expect(cell.label).toBe(`10월 13일 화요일, 음력 9월 3일, ${name}`);
  });
});

test('색 규칙의 항목은 모두 사전에 이름과 풀이 용어가 있습니다(A116)', () => {
  for (const { id } of scoreRules) {
    expect(names.valueName(SCORE_ITEM_CATEGORY, id)).not.toBeNull();
    expect(names.nameOf(scoreItemTermId(id) ?? '')).not.toBeNull();
  }
  expect(scoreItemTermId('new_item')).toBeNull();
});
