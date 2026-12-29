import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];
type Birth = Schemas['Birth'];
type Profile = Schemas['Profile'];
type City = Schemas['City'];

/** 바꾸면 사주를 다시 계산하는 항목. 화면의 줄과 확인 창의 순서입니다(A62). */
export const birthFields = ['date', 'time', 'gender', 'place'] as const;

export type BirthField = (typeof birthFields)[number];

/** 정보 수정 화면에서 바꿨지만 아직 저장하지 않은 값. 없는 것은 손대지 않은 항목입니다. */
export interface BirthEdits {
  readonly date?: Pick<Birth, 'calendar' | 'date' | 'isLeapMonth'>;
  readonly time?: Birth['time'];
  readonly gender?: Birth['gender'];
  readonly city?: City;
}

/** 화면에 보일 출생 정보. 출생지는 id뿐이라 이름을 아는 도시를 함께 둡니다. */
export type BirthOnScreen = Pick<Profile, 'birth' | 'birthCity'>;

/**
 * 저장된 값에 바꾼 것을 더합니다. 온보딩과 달리 한국 기기에서 고른 도시도 씁니다. 해외에서 태어나 한국에 사는 사람이
 * 출생지를 정하는 곳입니다(D29).
 */
export function applyEdits(
  { birth, birthCity }: BirthOnScreen,
  { date, time, gender, city }: BirthEdits,
): BirthOnScreen {
  const known = city ?? birthCity;
  return {
    birth: {
      ...birth,
      ...date,
      ...(time && { time }),
      ...(gender && { gender }),
      ...(city && { timezone: city.timezone, place: { status: 'city', cityId: city.id } }),
    },
    ...(known && { birthCity: known }),
  };
}

/** 값이 달라진 항목. 같은 값으로 되돌렸으면 빠집니다. */
export const changedFields = (before: Birth, after: Birth): BirthField[] =>
  birthFields.filter((field) => identityOf(before, field) !== identityOf(after, field));

/** 도시의 id. 도시를 고르지 않았으면(묻지 않음, 건너뜀) 한국 기준이라 null입니다(D29). */
export const birthCityIdOf = ({ place }: Birth): string | null =>
  (place.status === 'city' && place.cityId) || null;

function identityOf(birth: Birth, field: BirthField): string | null {
  switch (field) {
    case 'date': {
      const { year, month, day } = birth.date;
      const isLeapMonth = birth.calendar === 'lunar' && birth.isLeapMonth;
      return [birth.calendar, year, month, day, isLeapMonth].join();
    }
    case 'time':
      return birth.time.status === 'known' ? (birth.time.value ?? null) : null;
    case 'gender':
      return birth.gender;
    case 'place':
      return birthCityIdOf(birth);
  }
}
