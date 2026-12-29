import { focusTimePickOf } from '../model/daily-slots';
import { dayStartOf } from '../model/day-start';

import type { components } from '@/core/api/gen/schema';
import { dateIn, wallTimeIn } from '@/core/clock/timezone';
import { formatTime24 } from '@/core/l10n/date-format';
import { branches } from '@/core/l10n/ganji';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import type { TimeBandProps } from '@/design/components/today/time-band';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];
type Branch = Schemas['Branch'];
type FocusSlot = Schemas['FocusSlot'];

const MS_PER_BRANCH = 2 * 60 * 60 * 1000;

/** 낮과 밤의 시진(D122 ①). */
const periodBranches = {
  day: ['jin', 'sa', 'o', 'mi', 'shin', 'yu', 'sul'],
  night: ['hae', 'ja', 'chuk', 'in', 'myo'],
} as const satisfies Record<string, readonly Branch[]>;

type Period = keyof typeof periodBranches;

/** 띠의 칸 하나가 되는 시진. */
interface BandHour {
  readonly branch: Branch;
  readonly start: number;
  readonly end: number;
}

/**
 * 시간 칩 시트의 24시간 띠(V117). 낮이 시작하기 전에 열었으면 전날 밤 다섯 칸이 앞이고, 그 뒤면 낮 일곱 칸이 앞입니다.
 *
 * `now`만 흐르고 나머지는 시트를 연 때의 값을 줍니다. 열어 둔 채 낮이 시작하거나 날이 바뀌어도 칸은 그대로입니다
 * (A134 ⑧). 지금이 띠 밖이면 지금 줄이 없습니다(A140 ⑤).
 */
export function timeBandOf({
  daily,
  names,
  messages,
  language,
  timezone,
  isBeforeDayStart,
  now,
}: {
  daily: Schemas['Daily'];
  names: GlossaryNames;
  messages: Messages;
  language: AppLanguage;
  timezone: string;
  isBeforeDayStart: boolean;
  now: Date;
}): Omit<TimeBandProps, 'opened'> {
  const { focusTime } = daily.cards;
  const nightCard = focusTimePickOf(daily.cards, 'night', isBeforeDayStart)?.card;
  const { day, night } = bandHoursOf(daily, nightCard?.hours, isBeforeDayStart);
  const chosen = { day: focusTime.picks[0]?.branch, night: nightCard?.picks[0]?.branch };

  const cellsOf = (period: Period, hours: BandHours) =>
    hours.map(({ branch }) => ({
      label: branchLabelOf(branch, names, language),
      period,
      isChosen: branch === chosen[period],
    }));
  const cells = { day: cellsOf('day', day), night: cellsOf('night', night) };
  const [first, second] = isBeforeDayStart ? [night, day] : [day, night];
  const start = first[0].start;
  const end = endOf(second);

  const tickOf = (instant: number) => ({ time: clockIn(timezone, new Date(instant)) });
  const datedTickOf = (instant: number) => ({
    ...tickOf(instant),
    dayWord: dayWordOf(dateIn(new Date(instant), timezone), daily.date, messages),
  });
  const fraction = (now.getTime() - start) / (end - start);
  return {
    cells: isBeforeDayStart ? [...cells.night, ...cells.day] : [...cells.day, ...cells.night],
    headNames: { day: messages.todayLuckyTimeBandDay, night: messages.todayLuckyTimeBandNight },
    now:
      fraction >= 0 && fraction < 1
        ? { fraction, label: messages.todayLuckyTimeBandNow({ time: clockIn(timezone, now) }) }
        : undefined,
    ticks: { start: datedTickOf(start), boundary: tickOf(second[0].start), end: datedTickOf(end) },
  };
}

/** `instant`의 시간대 현지 `HH:mm`. */
export const clockIn = (timezone: string, instant: Date): string =>
  formatTime24(wallTimeIn(instant, timezone));

function dayWordOf(date: string, today: string, messages: Messages): string | undefined {
  if (date < today) return messages.todayLuckyTimeBandYesterday;
  if (date > today) return messages.todayLuckyTimeBandTomorrow;
  return undefined;
}

/** 칸의 글자. en은 동물 이름이 칸에 들어가지 않아 한자이고(V118 ⑤), 사전에 이름이 없어도 한자입니다. */
const branchLabelOf = (branch: Branch, names: GlossaryNames, language: AppLanguage): string =>
  (language === 'en' ? null : names.valueName('branch', branch)) ?? branches[branch].hanja;

/** 한 칸 이상입니다. */
type BandHours = readonly [BandHour, ...BandHour[]];

const endOf = (hours: BandHours): number => (hours.at(-1) ?? hours[0]).end;

/**
 * 낮과 밤의 칸. 응답의 시진을 쓰고, 쓸 수 없으면 이어지는 두 시간씩으로 셉니다(A140 ③).
 * 낮을 세었으면 밤도 세어 칸이 이어지게 합니다.
 */
function bandHoursOf(
  daily: Schemas['Daily'],
  receivedNight: readonly FocusSlot[] | undefined,
  isBeforeDayStart: boolean,
): Record<Period, BandHours> {
  const received = receivedHoursOf('day', daily.cards.focusTime.hours);
  const day = received ?? countedHoursOf('day', dayStartOf(daily).getTime());
  const nightStart = isBeforeDayStart
    ? day[0].start - periodBranches.night.length * MS_PER_BRANCH
    : endOf(day);
  const night = received && receivedHoursOf('night', receivedNight);
  return { day, night: night ?? countedHoursOf('night', nightStart) };
}

/** 응답의 시진을 시작 순서로, 같은 시진은 한 번만. 수가 맞지 않으면 쓰지 않습니다. */
function receivedHoursOf(
  period: Period,
  slots: readonly FocusSlot[] | undefined,
): BandHours | null {
  const hours = (slots ?? []).map(({ branch, start, end }) => ({
    branch,
    start: Date.parse(start),
    end: Date.parse(end),
  }));
  const [first, ...rest] = [...new Map(hours.map((hour) => [hour.start, hour])).values()].sort(
    (a, b) => a.start - b.start,
  );
  return first && rest.length + 1 === periodBranches[period].length ? [first, ...rest] : null;
}

function countedHoursOf(period: Period, from: number): BandHours {
  const hourAt = (branch: Branch, index: number): BandHour => {
    const start = from + index * MS_PER_BRANCH;
    return { branch, start, end: start + MS_PER_BRANCH };
  };
  const [first, ...rest] = periodBranches[period];
  return [hourAt(first, 0), ...rest.map((branch, index) => hourAt(branch, index + 1))];
}
