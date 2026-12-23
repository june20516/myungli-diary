import { UnexpectedError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, parseCalendarDate } from '@/core/clock/calendar-date';

type Schemas = components['schemas'];

export type BirthDate = Pick<Schemas['Birth'], 'calendar' | 'date' | 'isLeapMonth'>;

export interface LunarDateConversion {
  readonly solarDate: CalendarDate;
  /** 물은 음력 달에 윤달이 있는지. */
  readonly monthHasLeap: boolean;
}

export type BirthChecksRepository = ReturnType<typeof createBirthChecksRepository>;

/** 로그인하지 않고 부르는 출생 입력 확인. server는 입력을 저장하지 않습니다. */
export const createBirthChecksRepository = (options: {
  api: ApiClient;
  installationId: () => Promise<string>;
}) => ({
  /** `time`(`HH:MM`)이 속한 시진과 그날의 범위(D58). */
  async birthHour(birthDate: BirthDate, time: string): Promise<Schemas['BirthHour']> {
    const { calendar, date } = birthDate;
    const isLeapMonth = calendar === 'lunar' && birthDate.isLeapMonth;
    const installationId = await options.installationId();
    const body = { installationId, calendar, date, isLeapMonth, time };
    return dataOf(options.api.POST('/v1/birth-hour', { body }));
  },

  /** 음력 날짜를 양력으로 바꿉니다(D41). 그 달에 없는 날이면 422 `date.invalid`입니다. */
  async lunarToSolar(
    date: Schemas['LunarOrSolarDate'],
    isLeapMonth: boolean,
  ): Promise<LunarDateConversion> {
    const installationId = await options.installationId();
    const body = { installationId, date, isLeapMonth };
    const { solarDate, monthHasLeap } = await dataOf(options.api.POST('/v1/lunar-date', { body }));
    const parsed = parseCalendarDate(solarDate);
    if (!parsed) throw new UnexpectedError(new Error('양력 날짜 형식이 아닙니다'));
    return { solarDate: parsed, monthHasLeap };
  },
});
