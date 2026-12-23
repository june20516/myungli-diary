import { timeBandOf } from './time-band-data';

import type { components } from '@/core/api/gen/schema';
import { useClock, useMinute } from '@/core/clock/clock-context';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { TimeBand, type TimeBandProps } from '@/design/components/today/time-band';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

/** 시간 칩 시트의 24시간 띠. 시트를 연 때의 값을 받고, 지금 줄만 분마다 움직입니다(A134 ⑧). */
export function TodayTimeBand({
  opened,
  ...openedWith
}: Pick<TimeBandProps, 'opened'> & {
  daily: components['schemas']['Daily'];
  names: GlossaryNames;
  isBeforeDayStart: boolean;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const { timezone } = useClock();
  const now = useMinute();
  return (
    <TimeBand
      opened={opened}
      {...timeBandOf({ ...openedWith, messages, language, timezone, now })}
    />
  );
}
