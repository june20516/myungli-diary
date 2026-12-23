import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];
type Daily = Schemas['Daily'];
type DailyCards = Schemas['DailyCards'];
type SlotText = Schemas['SlotText'];

// 낮과 밤의 시간, 두 색, 두 덕일은 같은 슬롯을 함께 씁니다. 근거 시트가 문장 하나를 찾도록 `<슬롯>#<카드나 덕>`으로
// 가리킵니다(A134).

export const cardSlotId = ({ slot }: SlotText, card: keyof DailyCards): string => `${slot}#${card}`;

export const virtueSlotId = ({ kind, text }: Schemas['DayVirtue']): string =>
  `${text.slot}#${kind}`;

/** 슬롯 id나 위의 id가 가리키는 문장. 응답에 없으면 null입니다. */
export function dailySlotText(daily: Daily, slotId: string): SlotText | null {
  const { characterReason, fortune, guide, cards, dayVirtues } = daily;
  const [slot, part] = slotId.split('#');
  const candidates =
    part === undefined
      ? [
          ...[characterReason, fortune.head, fortune.tag, guide],
          ...[cards.color, cards.direction, cards.number, cards.focusTime].map(({ text }) => text),
        ]
      : [
          Object.hasOwn(cards, part) ? cards[part as keyof DailyCards]?.text : undefined,
          dayVirtues.find(({ kind }) => kind === part)?.text,
        ];
  return candidates.find((text) => text?.slot === slot) ?? null;
}

/** 시간 칩 하나가 가리키는 카드. */
export interface FocusTimePick {
  readonly card: Schemas['FocusTimeCard'];
  readonly evidenceSlotId: string;
}

/**
 * 낮 칩이나 밤 칩의 카드. 밤은 낮이 시작하기 전이면 지금 이어지는 전날 밤, 그 뒤면 오늘 밤입니다(D122 ⑦).
 * 그 밤의 카드가 응답에 없으면 null이고, 다른 밤으로 대신하지 않습니다.
 */
export function focusTimePickOf(
  cards: DailyCards,
  period: 'day' | 'night',
  isBeforeDayStart: boolean,
): FocusTimePick | null {
  const nightField = isBeforeDayStart ? 'previousNightFocusTime' : 'nightFocusTime';
  const field = period === 'day' ? 'focusTime' : nightField;
  const card = cards[field];
  return card ? { card, evidenceSlotId: cardSlotId(card.text, field) } : null;
}
