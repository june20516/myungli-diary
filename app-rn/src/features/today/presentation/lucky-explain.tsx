import type { TodayLuckyItem } from './lucky-items';
import { TodayTimeBand } from './today-time-band';

import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { timeBand } from '@/design/components/today/time-band';
import type { ExplainContent } from '@/features/depth/model/depth-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

/**
 * 행운 칩의 설명 시트. 색과 시간에는 그 카드의 근거 진입점이 있고, 시간에는 24시간 띠도 있습니다(V117, V118).
 * 색이 둘인 날은 어느 칸을 눌러도 두 색 시트 하나입니다(D119).
 */
export function luckyExplainOf(
  item: TodayLuckyItem,
  {
    messages,
    ...opened
  }: {
    daily: components['schemas']['Daily'];
    names: GlossaryNames;
    isBeforeDayStart: boolean;
    messages: Messages;
  },
): ExplainContent {
  const originOf = (slotId: string) =>
    ({ slotId, subject: { kind: 'daily', opened: opened.daily } }) as const;

  if (item.variant === 'color' && item.second) {
    const { second } = item;
    return {
      kind: 'colorPair',
      title: item.name,
      intro: messages.todayLuckyColorPairIntro,
      colors: [
        {
          ...{ element: item.element, name: item.value, body: item.explain },
          bodySlotId: 'today.lucky-color.body',
          origin: originOf(item.evidenceSlotId),
        },
        {
          ...{ element: second.element, name: second.value, body: second.explain },
          bodySlotId: 'today.lucky-color.second.body',
          origin: originOf(second.evidenceSlotId),
        },
      ],
    };
  }
  return {
    kind: 'sentence',
    title: item.name,
    body: item.explain,
    ...('evidenceSlotId' in item && { origin: originOf(item.evidenceSlotId) }),
    ...(item.variant === 'time' && {
      attachment: <TodayTimeBand {...opened} opened={item.period} />,
      attachmentGap: timeBand.sheetGap,
    }),
  };
}
