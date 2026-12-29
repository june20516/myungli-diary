import type { components } from '../api/gen/schema';

import { formatTime } from './date-format';
import type { AppLanguage, Messages } from './messages';

type Schemas = components['schemas'];

/** 지지의 이름. '시'는 붙이지 않고, 원고 틀(`{branch}시`)에 넣어 씁니다. */
export function branchName(messages: Messages, branch: Schemas['Branch']): string {
  const names: Record<Schemas['Branch'], string> = {
    ja: messages.branchJa,
    chuk: messages.branchChuk,
    in: messages.branchIn,
    myo: messages.branchMyo,
    jin: messages.branchJin,
    sa: messages.branchSa,
    o: messages.branchO,
    mi: messages.branchMi,
    shin: messages.branchShin,
    yu: messages.branchYu,
    sul: messages.branchSul,
    hae: messages.branchHae,
  };
  return names[branch];
}

/** 날의 성격 이름(`day-character` 배지 글자). */
export function dayKindName(messages: Messages, dayKind: Schemas['DayKind']): string {
  const names: Record<Schemas['DayKind'], string> = {
    yongsin_day: messages.dayKindYongsinDay,
    gwiin_day: messages.dayKindGwiinDay,
    gisin_day: messages.dayKindGisinDay,
    ordinary_day: messages.dayKindOrdinaryDay,
  };
  return names[dayKind];
}

export const genderLabel = (messages: Messages, gender: Schemas['Birth']['gender']): string =>
  gender === 'female' ? messages.genderFemale : messages.genderMale;

/** 출생 정보 줄의 달력 꼬리표: "양력", "음력", "음력 윤달". */
export function birthCalendarTag(
  messages: Messages,
  { calendar, isLeapMonth }: Pick<Schemas['Birth'], 'calendar' | 'isLeapMonth'>,
): string {
  if (calendar === 'solar') return messages.calendarSolar;
  return isLeapMonth
    ? `${messages.calendarLunar} ${messages.dayCellLeapMonth}`
    : messages.calendarLunar;
}

/** 출생지 도시: "도시, 나라". */
export const birthCityLabel = (city: Pick<Schemas['City'], 'name' | 'countryName'>): string =>
  `${city.name}, ${city.countryName}`;

/** 태어난 시각 `HH:mm`을 언어의 시각 모양으로 씁니다. 형식이 맞지 않으면 받은 값 그대로입니다. */
export function formatBirthClock(language: AppLanguage, value: string): string {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(value);
  return match ? formatTime(language, { hour: Number(match[1]), minute: Number(match[2]) }) : value;
}

/** 간지가 든 글. 화면에는 한자와 독음을 함께 쓰고(`癸未(계미)일`), 스크린리더에는 독음만 줍니다. */
export interface GanjiText {
  readonly shown: string;
  readonly spoken: string;
}
