import { dailyFixture } from '../../support/account-data';
import { withHours } from '../../support/focus-hours';

import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { dayStartOf } from '@/features/today/model/day-start';
import { timeBandOf } from '@/features/today/presentation/time-band-data';

const { ko } = messagesByLanguage;
const names = new GlossaryNames({
  values: {
    branch: {
      ...{ ja: '자', chuk: '축', in: '인', myo: '묘', jin: '진', sa: '사' },
      ...{ o: '오', mi: '미', shin: '신', yu: '유', sul: '술', hae: '해' },
    },
  },
});

type Daily = ReturnType<typeof dailyFixture>;
type Band = ReturnType<typeof timeBandOf>;
type BandOptions = Partial<Parameters<typeof timeBandOf>[0]> & { language?: AppLanguage };

const places = {
  seoul: { timezone: 'Asia/Seoul', offset: '+09:00' },
  losAngeles: { timezone: 'America/Los_Angeles', offset: '-07:00' },
};

/** 그곳의 현지 시각 `wall`(`2026-10-13T12:00`)에 그린 띠. */
function bandAt(
  wall: string,
  daily: Daily = dailyFixture(),
  place: keyof typeof places = 'seoul',
  options: BandOptions = {},
): Band {
  const { timezone, offset } = places[place];
  const now = new Date(`${wall}:00${offset}`);
  const { language = 'ko' } = options;
  return timeBandOf({
    ...{ daily, names, timezone, now, language, messages: messagesByLanguage[language] },
    isBeforeDayStart: now < dayStartOf(daily),
    ...options,
  });
}

const NOON = '2026-10-13T12:00';
const labels = ({ cells }: Band) => cells.map(({ label }) => label).join('');
const chosen = ({ cells }: Band) =>
  cells.filter(({ isChosen }) => isChosen).map(({ label, period }) => `${period} ${label}`);
const ticks = ({ ticks: { start, boundary, end } }: Band) =>
  [start, boundary, end].map(({ time, dayWord }) => [dayWord, time].filter(Boolean).join(' '));
const minutes = ({ now }: Band) => now && Math.round(now.fraction * 24 * 60);

describe('서울', () => {
  test('낮이 시작한 뒤에는 낮 일곱 칸 다음 밤 다섯 칸입니다', () => {
    const band = bandAt(NOON);
    expect(labels(band)).toBe('진사오미신유술해자축인묘');
    expect(band.cells.map(({ period }) => period)).toEqual([
      ...Array<string>(7).fill('day'),
      ...Array<string>(5).fill('night'),
    ]);
    expect(chosen(band)).toEqual(['day 신', 'night 축']);
    expect(ticks(band)).toEqual(['07:30', '21:30', `${ko.todayLuckyTimeBandTomorrow} 07:30`]);
    expect(band.headNames).toEqual({
      day: ko.todayLuckyTimeBandDay,
      night: ko.todayLuckyTimeBandNight,
    });
    expect(band.now?.label).toBe(ko.todayLuckyTimeBandNow({ time: '12:00' }));
    expect(minutes(band)).toBe(270);
  });

  test('낮이 시작하기 전에는 전날 밤이 앞이고 전날 밤 카드의 시진을 고릅니다', () => {
    const band = bandAt('2026-10-13T00:10');
    expect(labels(band)).toBe('해자축인묘진사오미신유술');
    expect(ticks(band)).toEqual([`${ko.todayLuckyTimeBandYesterday} 21:30`, '07:30', '21:30']);
    const previous = dailyFixture().cards.previousNightFocusTime?.picks[0]?.branch ?? '';
    expect(chosen(band)).toEqual([`night ${names.valueName('branch', previous) ?? ''}`, 'day 신']);
    expect(minutes(band)).toBe(160);
  });

  test('열어 둔 채 낮이 시작하면 지금 줄만 움직입니다(A134 ⑧)', () => {
    const { now: _, ...opened } = bandAt('2026-10-13T07:29');
    const { now, ...later } = bandAt('2026-10-13T08:00', undefined, 'seoul', {
      isBeforeDayStart: true,
    });
    expect(later).toEqual(opened);
    expect(now?.label).toBe(ko.todayLuckyTimeBandNow({ time: '08:00' }));
    expect(now?.fraction).toBeCloseTo(630 / 1440);
  });

  test('지금이 띠 밖이면 지금 줄이 없습니다(A140 ⑤)', () => {
    const openedByDay = (wall: string) =>
      minutes(bandAt(wall, undefined, 'seoul', { isBeforeDayStart: false }));
    expect(openedByDay('2026-10-13T07:30')).toBe(0);
    expect(openedByDay('2026-10-14T07:29')).toBe(1439);
    expect(openedByDay('2026-10-14T07:30')).toBeUndefined();
    expect(openedByDay('2026-10-12T23:00')).toBeUndefined();
  });

  test('밤 카드가 없으면 밤에서 고른 칸이 없습니다', () => {
    const daily = dailyFixture();
    delete daily.cards.nightFocusTime;
    expect(chosen(bandAt(NOON, daily))).toEqual(['day 신']);
  });

  test.each(['00:10', '07:29', '07:30', '12:00'])(
    '%s: 시진이 없는 옛 응답도 같은 띠입니다',
    (time) => {
      const wall = `2026-10-13T${time}`;
      expect(bandAt(wall, withHours(dailyFixture(), 'focusTime'))).toEqual(bandAt(wall));
    },
  );
});

describe('로스앤젤레스', () => {
  const losAngeles = () => dailyFixture('member-overseas');
  const BY_DAY = ['08:00', '22:00', `${ko.todayLuckyTimeBandTomorrow} 08:00`];

  test('칸의 경계와 눈금이 응답의 시진 시각입니다(#1064)', () => {
    const after = bandAt(NOON, losAngeles(), 'losAngeles');
    expect(labels(after)).toBe('진사오미신유술해자축인묘');
    expect(ticks(after)).toEqual(BY_DAY);
    expect(minutes(after)).toBe(240);
    expect(chosen(after)).toEqual(['day 신', 'night 축']);

    const before = bandAt('2026-10-13T07:30', losAngeles(), 'losAngeles');
    expect(labels(before)).toBe('해자축인묘진사오미신유술');
    expect(ticks(before)).toEqual([`${ko.todayLuckyTimeBandYesterday} 22:00`, '08:00', '22:00']);
    expect(minutes(before)).toBe(570);
  });

  test.each([undefined, []])('낮 시진이 없으면(%p) 한국 시각 07:30부터 셉니다(A140 ③)', (hours) => {
    const daily = withHours(losAngeles(), 'focusTime', hours);
    const noon = bandAt(NOON, daily, 'losAngeles');
    expect(labels(noon)).toBe('진사오미신유술해자축인묘');
    expect(ticks(noon)).toEqual([`${ko.todayLuckyTimeBandYesterday} 15:30`, '05:30', '15:30']);
    expect(minutes(noon)).toBe(1230);
    const dawn = bandAt('2026-10-13T02:00', daily, 'losAngeles');
    expect(ticks(dawn)).toEqual(ticks(noon));
    expect(minutes(dawn)).toBe(630);
  });

  test('밤 카드가 없으면 밤 다섯 칸은 낮에 이어 두 시간씩입니다', () => {
    const daily = losAngeles();
    delete daily.cards.nightFocusTime;
    delete daily.cards.previousNightFocusTime;
    const after = bandAt(NOON, daily, 'losAngeles');
    expect(ticks(after)).toEqual(BY_DAY);
    expect(chosen(after)).toEqual(['day 신']);
    const before = bandAt('2026-10-13T07:00', daily, 'losAngeles');
    expect(ticks(before)).toEqual([`${ko.todayLuckyTimeBandYesterday} 22:00`, '08:00', '22:00']);
  });

  const nightHours = losAngeles().cards.nightFocusTime?.hours ?? [];
  test.each([
    ['없으면', undefined],
    ['비면', []],
    ['모자라면', nightHours.slice(0, 3)],
    ['겹치면 하나로 보고', [...nightHours.slice(-1), ...nightHours]],
  ])('밤 시진이 %s 띠는 그대로 열두 칸입니다', (_, hours) => {
    const daily = withHours(losAngeles(), 'nightFocusTime', hours);
    const band = bandAt(NOON, daily, 'losAngeles');
    expect(labels(band)).toBe('진사오미신유술해자축인묘');
    expect(ticks(band)).toEqual(BY_DAY);
    expect(chosen(band)).toEqual(['day 신', 'night 축']);
  });
});

test('en이거나 사전에 이름이 없으면 지지의 한자입니다', () => {
  const HANJA = '辰巳午未申酉戌亥子丑寅卯';
  expect(labels(bandAt(NOON, undefined, 'seoul', { language: 'en' }))).toBe(HANJA);
  expect(labels(bandAt(NOON, undefined, 'seoul', { names: new GlossaryNames({}) }))).toBe(HANJA);
});
