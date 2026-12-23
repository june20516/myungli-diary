import { cardSlotId, focusTimePickOf } from '../model/daily-slots';

import { clockIn } from './time-band-data';

import type { components } from '@/core/api/gen/schema';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import type { LuckyItem } from '@/design/components/today/lucky-card';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

type LuckyOf<Variant extends LuckyItem['variant']> = Extract<LuckyItem, { variant: Variant }>;

/** 칩을 눌렀을 때의 시트에 보이는 문장. */
interface Explained {
  readonly explain: Schemas['RenderedText'];
}

/** 근거 시트로 이어지는 문장. */
interface Evidenced extends Explained {
  readonly evidenceSlotId: string;
}

/** 행운 항목 하나와 그 시트의 값. 방향과 숫자에는 근거 입구가 없습니다(V118). */
export type TodayLuckyItem =
  | (Omit<LuckyOf<'color'>, 'second'> &
      Evidenced & { readonly second?: NonNullable<LuckyOf<'color'>['second']> & Evidenced })
  | (LuckyOf<'direction' | 'number'> & Explained)
  | (LuckyOf<'time'> & Evidenced);

/** 시작과 끝 사이의 글자(V52, W44). */
const rangeJoins: Record<AppLanguage, string> = { ko: '~', en: ' to ', ja: '〜' };

/** 시진 하나를 시간대 현지의 24시간 범위로 씁니다(`09:30~11:30`). */
export const formatFocusRange = (
  { start, end }: Pick<Schemas['FocusSlot'], 'start' | 'end'>,
  timezone: string,
  language: AppLanguage,
): string =>
  [start, end].map((time) => clockIn(timezone, new Date(time))).join(rangeJoins[language]);

/** 색, 방향, 숫자, 낮과 밤의 시간(D122 ⑦, V115, V116). 밤 카드가 없으면 밤 칩만 없습니다. */
export function luckyItemsOf({
  cards,
  names,
  messages,
  language,
  timezone,
  isBeforeDayStart,
}: {
  cards: Schemas['DailyCards'];
  names: GlossaryNames;
  messages: Messages;
  language: AppLanguage;
  timezone: string;
  isBeforeDayStart: boolean;
}): TodayLuckyItem[] {
  const { color, secondColor, direction, number } = cards;
  const colorOf = ({ element, text }: Schemas['ColorCard'], field: 'color' | 'secondColor') => ({
    element,
    value: names.valueName('color', element) ?? element,
    ...{ explain: text.text, evidenceSlotId: cardSlotId(text, field) },
  });

  /** 칩에는 고른 시진 가운데 첫째 하나만 보입니다(D122 ⑤). */
  function timeOf(period: 'day' | 'night') {
    const pick = focusTimePickOf(cards, period, isBeforeDayStart);
    const slot = pick?.card.picks[0];
    if (!pick || !slot) return null;
    return {
      variant: 'time',
      value: formatFocusRange(slot, timezone, language),
      explain: pick.card.text.text,
      evidenceSlotId: pick.evidenceSlotId,
    } as const;
  }
  const day = timeOf('day');
  const night = timeOf('night');
  return [
    {
      variant: 'color',
      name: messages.todayLuckyColorName,
      ...colorOf(color, 'color'),
      ...(secondColor && { second: colorOf(secondColor, 'secondColor') }),
    },
    {
      variant: 'direction',
      name: messages.todayLuckyDirectionName,
      value: directionName(messages, direction.direction),
      explain: direction.text.text,
    },
    {
      variant: 'number',
      name: messages.todayLuckyNumberName,
      value: String(number.number),
      explain: number.text.text,
    },
    ...(day ? [{ ...day, period: 'day', name: messages.todayLuckyTimeDayTitle } as const] : []),
    ...(night
      ? [
          {
            ...night,
            period: 'night',
            name: messages.todayLuckyTimeNightTitle,
            word: isBeforeDayStart
              ? messages.todayLuckyTimeNightDawn
              : messages.todayLuckyTimeNightTonight,
          } as const,
        ]
      : []),
  ];
}

export function directionName(messages: Messages, direction: Schemas['Direction']): string {
  const directionNames: Record<Schemas['Direction'], string> = {
    n: messages.direction8N,
    ne: messages.direction8Ne,
    e: messages.direction8E,
    se: messages.direction8Se,
    s: messages.direction8S,
    sw: messages.direction8Sw,
    w: messages.direction8W,
    nw: messages.direction8Nw,
  };
  return directionNames[direction];
}
