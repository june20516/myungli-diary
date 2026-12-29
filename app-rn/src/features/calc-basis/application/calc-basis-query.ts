import { queryOptions, skipToken } from '@tanstack/react-query';

import { timeBasisOf } from '../model/time-basis';

import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, calendarDate } from '@/core/clock/calendar-date';
import { birthOf, type OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';

type Schemas = components['schemas'];

/** 경도 보정에 쓰는 출생 입력. */
type BasisInput = Pick<
  Schemas['Birth'],
  'calendar' | 'date' | 'isLeapMonth' | 'time' | 'timezone'
> & { readonly cityLongitude?: number };

/** 음력 날짜의 양력 날짜. 바꾸지 못하면 던집니다. */
type LunarToSolar = (
  date: Schemas['LunarOrSolarDate'],
  isLeapMonth: boolean,
) => Promise<{ readonly solarDate: CalendarDate }>;

/** 프로필 사본의 입력. 도시를 골랐는데 그 도시의 정보가 없으면(옛 사본) null입니다. */
export function basisInputOfProfile({ birth, birthCity }: Schemas['Profile']): BasisInput | null {
  if (birth.place.status !== 'city') return pickBasisInput(birth);
  return birthCity ? { ...pickBasisInput(birth), cityLongitude: birthCity.longitude } : null;
}

/** 온보딩 입력. 아직 다 받지 못했거나, 한국 밖 기기에서 도시를 고르기 전이면 null입니다. */
export function basisInputOfDraft(
  draft: OnboardingDraft,
  isKoreaRegion: boolean,
): BasisInput | null {
  // 성별은 경도 보정에 쓰지 않으므로, 아직 묻지 않았어도 계산합니다.
  const birth = birthOf({ ...draft, gender: draft.gender ?? 'female' }, isKoreaRegion);
  if (!birth) return null;
  return {
    ...pickBasisInput(birth),
    ...(birth.place.status === 'city' && draft.city && { cityLongitude: draft.city.longitude }),
  };
}

const pickBasisInput = ({ calendar, date, isLeapMonth, time, timezone }: Schemas['Birth']) => ({
  calendar,
  date,
  isLeapMonth,
  time,
  timezone,
});

/**
 * 계산 기준 화면의 경도 보정(A28). 입력이 없거나 음력을 바꾸지 못하면 값이 없어, 화면이 경도 문단을 그리지 않습니다(A29).
 * 구한 값은 두고, 실패는 두지 않아 다시 열면 다시 시도합니다.
 */
export const timeBasisOptions = (lunarToSolar: LunarToSolar, input: BasisInput | null) =>
  queryOptions({
    queryKey: ['time-basis', input],
    queryFn: input
      ? async () => timeBasisOf({ ...input, solarDate: await solarDateOf(input, lunarToSolar) })
      : skipToken,
    gcTime: Infinity,
  });

async function solarDateOf(
  { calendar, date, isLeapMonth }: BasisInput,
  lunarToSolar: LunarToSolar,
) {
  if (calendar === 'solar') return calendarDate(date.year, date.month, date.day);
  return (await lunarToSolar(date, isLeapMonth)).solarDate;
}
