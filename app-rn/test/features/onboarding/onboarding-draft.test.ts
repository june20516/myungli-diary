import type { components } from '@/core/api/gen/schema';
import {
  birthOf,
  EMPTY_DRAFT,
  isDraftComplete,
  type OnboardingDraft,
  parseDraft,
  serializeDraft,
} from '@/features/onboarding/model/onboarding-draft';

const newYork: components['schemas']['City'] = {
  id: '5128581',
  name: 'New York City',
  country: 'US',
  countryName: 'United States',
  regionName: 'New York',
  timezone: 'America/New_York',
  longitude: -74.006,
};

const solar: OnboardingDraft = {
  honorific: '하늘',
  calendar: 'solar',
  date: { year: 1990, month: 5, day: 17 },
  isLeapMonth: false,
  time: { status: 'known', value: '04:00' },
  gender: 'female',
  city: null,
};
const lunarAbroad: OnboardingDraft = {
  ...solar,
  calendar: 'lunar',
  isLeapMonth: true,
  time: { status: 'unknown' },
  city: newYork,
};

describe('저장 형식', () => {
  test.each([
    ['양력', solar],
    ['음력 윤달, 시간 모름, 도시', lunarAbroad],
    ['빈 입력', EMPTY_DRAFT],
  ])('쓴 것을 그대로 읽습니다: %s', (_, draft) => {
    expect(parseDraft(serializeDraft(draft))).toEqual(draft);
  });

  // Flutter 앱의 `OnboardingDraft.toJson`이 쓰는 모양입니다. 이어받은 행이 이 모양입니다.
  test('Flutter 앱이 쓴 입력을 읽습니다', () => {
    const written = {
      v: 1,
      honorific: '하늘',
      calendar: 'lunar',
      date: { year: 1990, month: 5, day: 17 },
      isLeapMonth: true,
      time: { status: 'unknown', value: null },
      gender: 'female',
      city: newYork,
    };
    expect(parseDraft(JSON.stringify(written))).toEqual(lunarAbroad);
  });

  const withCity = (city: object) => JSON.stringify({ v: 1, ...solar, city });

  test('경도가 없는 옛 도시는 고르지 않은 것으로 봅니다', () => {
    expect(parseDraft(withCity({ ...newYork, longitude: undefined }))?.city).toBeNull();
  });

  test('나라 이름이 없던 옛 도시는 나라 코드로 채웁니다', () => {
    expect(parseDraft(withCity({ ...newYork, countryName: undefined }))?.city?.countryName).toBe(
      'US',
    );
  });

  test.each([
    'not json',
    '[]',
    'null',
    '{"v":2}',
    '{"v":1,"gender":"x"}',
    '{"v":1,"honorific":3}',
    '{"v":1,"calendar":"julian"}',
    '{"v":1,"isLeapMonth":"yes"}',
    '{"v":1,"date":{"year":1899,"month":1,"day":1}}',
    '{"v":1,"date":{"year":1990,"month":13,"day":1}}',
    '{"v":1,"date":{"year":1990,"month":1,"day":32}}',
    '{"v":1,"time":{"status":"known","value":"24:00"}}',
    '{"v":1,"city":{"longitude":1}}',
  ])('판이 다르거나 깨졌으면 null입니다: %s', (source) => {
    expect(parseDraft(source)).toBeNull();
  });
});

describe('프로필로 보낼 출생 입력', () => {
  test('한국 기기는 출생지를 묻지 않고, 남은 도시도 쓰지 않습니다(D29)', () => {
    const expected = { timezone: 'Asia/Seoul', place: { status: 'not_asked' } };
    expect(birthOf(solar, true)).toMatchObject(expected);
    expect(birthOf({ ...solar, city: newYork }, true)).toMatchObject(expected);
  });

  test('한국 밖 기기는 고른 도시와 그 시간대입니다', () => {
    expect(birthOf(lunarAbroad, false)).toMatchObject({
      timezone: 'America/New_York',
      place: { status: 'city', cityId: '5128581' },
    });
    expect(birthOf(solar, false)).toBeNull();
  });

  test('윤달은 음력일 때만 보냅니다', () => {
    expect(birthOf(lunarAbroad, true)?.isLeapMonth).toBe(true);
    expect(birthOf({ ...lunarAbroad, calendar: 'solar' }, true)?.isLeapMonth).toBe(false);
  });

  test.each(['calendar', 'date', 'time', 'gender'] as const)('%s가 없으면 null입니다', (field) => {
    expect(birthOf({ ...solar, [field]: null }, true)).toBeNull();
  });
});

test('호칭과 출생 입력을 다 받아야 완성입니다', () => {
  expect(isDraftComplete(solar, true)).toBe(true);
  expect(isDraftComplete(solar, false)).toBe(false);
  expect(isDraftComplete({ ...solar, city: newYork }, false)).toBe(true);
  expect(isDraftComplete({ ...solar, honorific: null }, true)).toBe(false);
  expect(isDraftComplete({ ...solar, honorific: '  ' }, true)).toBe(false);
});
