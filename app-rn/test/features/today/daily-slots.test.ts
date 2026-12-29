import { dailyFixture } from '../../support/account-data';
import { withHours } from '../../support/focus-hours';

import {
  cardSlotId,
  dailySlotText,
  focusTimePickOf,
  virtueSlotId,
} from '@/features/today/model/daily-slots';
import { dayStartOf } from '@/features/today/model/day-start';

const seoul = dailyFixture();
const losAngeles = dailyFixture('member-overseas');
const pair = dailyFixture('daily-pair-virtue');

describe('낮이 시작하는 순간(D122 ⑦)', () => {
  const KOREAN_MORNING = new Date('2026-10-13T07:30:00+09:00');

  test('낮 카드의 첫 시진(진시)의 시작입니다', () => {
    expect(dayStartOf(seoul)).toEqual(KOREAN_MORNING);
    expect(dayStartOf(losAngeles)).toEqual(new Date('2026-10-13T08:00:00-07:00'));
  });

  test('시진의 순서가 섞여 와도 가장 이른 시작입니다', () => {
    const reversed = [...(losAngeles.cards.focusTime.hours ?? [])].reverse();
    expect(dayStartOf(withHours(losAngeles, 'focusTime', reversed))).toEqual(
      new Date('2026-10-13T08:00:00-07:00'),
    );
  });

  test('시진이 없거나 비면 그날 한국 시각 07:30입니다', () => {
    expect(dayStartOf(withHours(seoul, 'focusTime'))).toEqual(KOREAN_MORNING);
    expect(dayStartOf(withHours(seoul, 'focusTime', []))).toEqual(KOREAN_MORNING);
    expect(dayStartOf(withHours(losAngeles, 'focusTime'))).toEqual(KOREAN_MORNING);
  });
});

describe('같은 슬롯을 함께 쓰는 문장(A134)', () => {
  test('낮, 오늘 밤, 전날 밤은 id가 달라 각자의 문장을 찾습니다', () => {
    const { cards } = seoul;
    const picks = [
      focusTimePickOf(cards, 'day', true),
      focusTimePickOf(cards, 'night', false),
      focusTimePickOf(cards, 'night', true),
    ];
    const expected = [cards.focusTime, cards.nightFocusTime, cards.previousNightFocusTime];
    expect(picks.map((pick) => pick?.card)).toEqual(expected);
    expect(picks.map((pick) => dailySlotText(seoul, pick?.evidenceSlotId ?? ''))).toEqual(
      expected.map((card) => card?.text),
    );
    expect(new Set(picks.map((pick) => pick?.evidenceSlotId)).size).toBe(3);
  });

  test('그 밤의 카드가 없으면 다른 밤으로 대신하지 않습니다', () => {
    const { previousNightFocusTime: _, ...cards } = seoul.cards;
    expect(focusTimePickOf(cards, 'night', true)).toBeNull();
    expect(focusTimePickOf(cards, 'night', false)?.card).toBe(cards.nightFocusTime);
  });

  test('슬롯 id만 주면 그 슬롯의 첫 문장입니다', () => {
    expect(dailySlotText(seoul, 'daily.focus_time')).toBe(seoul.cards.focusTime.text);
    expect(dailySlotText(seoul, 'daily.fortune.head')).toBe(seoul.fortune.head);
  });

  test.each([
    'daily.color#nightFocusTime',
    'daily.focus_time#unknown',
    'daily.focus_time#toString',
    'daily.color#secondColor',
    'daily.color#cheondeok_day',
    'unknown',
  ])('%s는 이 응답에 없습니다', (id) => {
    expect(dailySlotText(seoul, id)).toBeNull();
  });

  test('두 색은 카드마다의 문장을 찾습니다', () => {
    const { color, secondColor } = pair.cards;
    if (!secondColor) throw new Error('색이 둘인 fixture여야 합니다');
    expect(cardSlotId(color.text, 'color')).toBe('daily.color#color');
    expect(dailySlotText(pair, cardSlotId(color.text, 'color'))).toBe(color.text);
    expect(dailySlotText(pair, cardSlotId(secondColor.text, 'secondColor'))).toBe(secondColor.text);
  });

  test('두 덕일은 덕마다의 문장을 찾습니다', () => {
    expect(new Set(pair.dayVirtues.map(({ text }) => text.slot)).size).toBe(1);
    expect(pair.dayVirtues).toHaveLength(2);
    for (const virtue of pair.dayVirtues) {
      expect(dailySlotText(pair, virtueSlotId(virtue))).toBe(virtue.text);
      expect(dailySlotText(seoul, virtueSlotId(virtue))).toBeNull();
    }
    expect(dailySlotText(pair, 'daily.color#cheondeok_day')).toBeNull();
  });
});
