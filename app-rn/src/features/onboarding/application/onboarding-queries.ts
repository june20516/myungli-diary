import { queryOptions, skipToken } from '@tanstack/react-query';

import type {
  BirthChecksRepository,
  BirthDate,
  LunarDateConversion,
} from '../data/birth-checks-repository';
import type { PreviewRepository } from '../data/preview-repository';

import { ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];

/** 같은 입력으로 받은 답은 다시 묻지 않습니다. 실패는 두지 않아 다시 열면 다시 묻고, 로그아웃하면 모두 버립니다. */
const KEEP_ANSWER = { gcTime: Infinity };

/** 시진 확인 줄(D58). 한국 기기에서만 묻고, 받지 못하면 화면이 줄을 그리지 않습니다(A20). */
export const birthHourOptions = (
  checks: BirthChecksRepository,
  {
    birthDate,
    time,
    isKoreaRegion,
  }: { birthDate: BirthDate | null; time: string; isKoreaRegion: boolean },
) =>
  queryOptions({
    queryKey: ['birth-hour', birthDate, time],
    queryFn: birthDate && isKoreaRegion ? () => checks.birthHour(birthDate, time) : skipToken,
    ...KEEP_ANSWER,
  });

/** 음력 생일을 확인한 결과(A20 ④). */
export type LunarBirthCheck = Pick<LunarDateConversion, 'monthHasLeap'> &
  (
    | Pick<LunarDateConversion, 'solarDate'>
    /** 그 달에 없는 날(작은달의 30일)일 때의 오류. */
    | { readonly dayError: ProblemError }
  );

export const lunarBirthCheckOptions = (
  checks: BirthChecksRepository,
  date: Schemas['LunarOrSolarDate'],
  wantsLeap: boolean,
) =>
  queryOptions({
    queryKey: ['lunar-birth', date, wantsLeap],
    queryFn: () => checkLunarBirth(checks, date, wantsLeap),
  });

/**
 * 그 달 1일로 먼저 물어 윤달이 있는지 알고, 고른 날로 한 번 더 묻습니다(server 안내 #165).
 * 윤달을 골랐어도 그 달에 윤달이 없으면 평달로 묻습니다.
 */
async function checkLunarBirth(
  checks: BirthChecksRepository,
  date: Schemas['LunarOrSolarDate'],
  wantsLeap: boolean,
): Promise<LunarBirthCheck> {
  const firstDay = await checks.lunarToSolar({ ...date, day: 1 }, false);
  const { monthHasLeap } = firstDay;
  const isLeapMonth = wantsLeap && monthHasLeap;
  if (date.day === 1 && !isLeapMonth) return firstDay;
  try {
    const { solarDate } = await checks.lunarToSolar(date, isLeapMonth);
    return { monthHasLeap, solarDate };
  } catch (error) {
    if (error instanceof ProblemError && error.code === 'date.invalid') {
      return { monthHasLeap, dayError: error };
    }
    throw error;
  }
}

/**
 * 첫 풀이. 설치마다 한 번만 받을 수 있어 같은 출생 입력이면 받아 둔 것을 씁니다.
 * 입력이 덜 찼으면(`birth`가 null) 묻지 않습니다. 화면이 온보딩 첫 단계로 보냅니다.
 */
export const previewOptions = (previews: PreviewRepository, birth: Schemas['Birth'] | null) =>
  queryOptions({
    queryKey: ['preview', birth],
    queryFn: birth ? () => previews.create(birth) : skipToken,
    ...KEEP_ANSWER,
  });
