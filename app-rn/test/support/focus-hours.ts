import type { components } from '@/core/api/gen/schema';

type Daily = components['schemas']['Daily'];

/** 시간 카드의 시진만 바꾼 응답. 주지 않으면 시진이 없는 옛 응답이 됩니다. */
export function withHours(
  daily: Daily,
  field: 'focusTime' | 'nightFocusTime',
  hours?: components['schemas']['FocusSlot'][],
): Daily {
  const { hours: _, ...card } = daily.cards[field] ?? daily.cards.focusTime;
  return {
    ...daily,
    cards: { ...daily.cards, [field]: hours ? { ...card, hours } : card },
  };
}
