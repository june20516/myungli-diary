import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];
type Birth = Schemas['Birth'];
type City = Schemas['City'];

/** 저장 형식의 판. Flutter 앱이 쓴 행도 같은 형식이라 그대로 이어 씁니다. */
const FORMAT_VERSION = 1;

/** 출생지를 묻지 않는 한국 출생의 시간대(D29). */
const KOREA_TIMEZONE = 'Asia/Seoul';

/** 온보딩에서 받은 입력. 아직 받지 못한 값은 null입니다. */
export interface OnboardingDraft {
  readonly honorific: string | null;
  readonly calendar: Schemas['CalendarType'] | null;
  /** `calendar` 기준의 생년월일. */
  readonly date: Schemas['LunarOrSolarDate'] | null;
  /** 양력이면 의미가 없습니다. */
  readonly isLeapMonth: boolean;
  readonly time: Schemas['BirthTime'] | null;
  readonly gender: Birth['gender'] | null;
  /** 한국 밖 기기에서만 받습니다. */
  readonly city: City | null;
}

export const EMPTY_DRAFT: OnboardingDraft = {
  honorific: null,
  calendar: null,
  date: null,
  isLeapMonth: false,
  time: null,
  gender: null,
  city: null,
};

/** 아직 아무것도 받지 않았는지. */
export const isEmptyDraft = (draft: OnboardingDraft): boolean =>
  (Object.keys(EMPTY_DRAFT) as (keyof OnboardingDraft)[]).every(
    (key) => draft[key] === EMPTY_DRAFT[key],
  );

/**
 * 프로필로 보낼 출생 입력. 받지 못한 값이 있으면 null입니다.
 * 한국 기기는 출생지를 묻지 않으므로, 남은 도시가 있어도 쓰지 않습니다(D29).
 */
export function birthOf(draft: OnboardingDraft, isKoreaRegion: boolean): Birth | null {
  const { calendar, date, time, gender } = draft;
  if (!calendar || !date || !time || !gender) return null;
  const city = isKoreaRegion ? null : draft.city;
  if (!isKoreaRegion && !city) return null;
  return {
    calendar,
    date,
    isLeapMonth: calendar === 'lunar' && draft.isLeapMonth,
    time,
    gender,
    timezone: city?.timezone ?? KOREA_TIMEZONE,
    place: city ? { status: 'city', cityId: city.id } : { status: 'not_asked' },
  };
}

/** 받은 생일. 아직이면 null입니다. */
export const birthDateOf = ({
  calendar,
  date,
  isLeapMonth,
}: OnboardingDraft): Pick<Birth, 'calendar' | 'date' | 'isLeapMonth'> | null =>
  calendar && date && { calendar, date, isLeapMonth };

/** 프로필을 만들 만큼 다 받았는지. */
export const isDraftComplete = (draft: OnboardingDraft, isKoreaRegion: boolean): boolean =>
  Boolean(draft.honorific?.trim()) && birthOf(draft, isKoreaRegion) !== null;

export const serializeDraft = (draft: OnboardingDraft): string =>
  JSON.stringify({ v: FORMAT_VERSION, ...draft });

/** 저장한 글자를 읽습니다. 판이 다르거나 값이 깨졌으면 null이라 처음부터 받습니다. */
export function parseDraft(source: string): OnboardingDraft | null {
  try {
    const json = objectOf(JSON.parse(source));
    if (json.v !== FORMAT_VERSION) return null;
    return {
      honorific: nullable(json.honorific, textOf),
      calendar: nullable(json.calendar, oneOf('solar', 'lunar')),
      date: nullable(json.date, dateOf),
      isLeapMonth: nullable(json.isLeapMonth, booleanOf) ?? false,
      time: nullable(json.time, timeOf),
      gender: nullable(json.gender, oneOf('male', 'female')),
      city: nullable(json.city, cityOf),
    };
  } catch {
    return null;
  }
}

function dateOf(value: unknown): Schemas['LunarOrSolarDate'] {
  const json = objectOf(value);
  return {
    year: integerIn(json.year, 1900, 2099),
    month: integerIn(json.month, 1, 12),
    day: integerIn(json.day, 1, 31),
  };
}

function timeOf(value: unknown): Schemas['BirthTime'] {
  const json = objectOf(value);
  const status = oneOf('known', 'unknown')(json.status);
  const clock = nullable(json.value, textOf);
  if (clock === null) return { status };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)) throw malformed();
  return { status, value: clock };
}

/** 경도가 없는 옛 도시는 고르지 않은 것으로 봅니다. 진입 계산이 출생지를 다시 묻습니다. */
function cityOf(value: unknown): City | null {
  const json = objectOf(value);
  if (json.longitude === undefined || json.longitude === null) return null;
  if (typeof json.longitude !== 'number') throw malformed();
  const country = textOf(json.country);
  const regionName = nullable(json.regionName, textOf);
  return {
    id: textOf(json.id),
    name: textOf(json.name),
    country,
    // 나라 이름이 없던 때의 입력은 나라 코드로 채웁니다. 프로필에는 도시 id와 시간대만 갑니다.
    countryName: nullable(json.countryName, textOf) ?? country,
    ...(regionName !== null && { regionName }),
    timezone: textOf(json.timezone),
    longitude: json.longitude,
  };
}

const malformed = () => new TypeError('온보딩 입력이 깨졌습니다');

const nullable = <T>(value: unknown, read: (value: unknown) => T): T | null =>
  value === undefined || value === null ? null : read(value);

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw malformed();
  return value as Record<string, unknown>;
}

function textOf(value: unknown): string {
  if (typeof value !== 'string') throw malformed();
  return value;
}

function booleanOf(value: unknown): boolean {
  if (typeof value !== 'boolean') throw malformed();
  return value;
}

function integerIn(value: unknown, min: number, max: number): number {
  if (!Number.isInteger(value) || Number(value) < min || Number(value) > max) throw malformed();
  return Number(value);
}

const oneOf =
  <const T extends string>(...allowed: T[]) =>
  (value: unknown): T => {
    const found = allowed.find((candidate) => candidate === value);
    if (found === undefined) throw malformed();
    return found;
  };
