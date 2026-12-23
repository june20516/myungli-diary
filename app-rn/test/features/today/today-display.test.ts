import { dailyFixture } from '../../support/account-data';

import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { directionName, formatFocusRange } from '@/features/today/presentation/lucky-items';
import { todayDictionaryGapsOf, todayDisplayOf } from '@/features/today/presentation/today-display';

const { ko } = messagesByLanguage;
const names = new GlossaryNames({
  values: {
    color: { wood: '초록', water: '검정', earth: '노랑' },
    tag: { cheoneul_gwiin: '천을귀인', harmony: '합', yangin: '양인' },
    ten_god_group: { bigyeop: '비겁', siksang: '식상' },
  },
});

type Daily = ReturnType<typeof dailyFixture>;

function displayOf(
  daily: Daily,
  options: { language?: AppLanguage; isBeforeDayStart?: boolean; names?: GlossaryNames } = {},
) {
  const { language = 'ko' } = options;
  return todayDisplayOf({
    ...{ daily, names, language, messages: messagesByLanguage[language] },
    ...{ timezone: 'Asia/Seoul', isBeforeDayStart: false, ...options },
  });
}

function dailyWith(change: (daily: Daily) => void, scenario?: string): Daily {
  const daily = dailyFixture(scenario);
  change(daily);
  return daily;
}

const tag = (key: string) => ({ key, polarity: 'good' as const });

describe('길한 시간의 범위', () => {
  const morning = { start: '2026-10-13T09:30:00+09:00', end: '2026-10-13T11:30:00+09:00' };

  test('프로필 시간대의 24시간 표기입니다', () => {
    const inUtc = { start: '2026-10-13T00:30:00Z', end: '2026-10-13T02:30:00Z' };
    expect(formatFocusRange(morning, 'Asia/Seoul', 'ko')).toBe('09:30~11:30');
    expect(formatFocusRange(inUtc, 'Asia/Seoul', 'ko')).toBe('09:30~11:30');
    expect(formatFocusRange(morning, 'America/New_York', 'ko')).toBe('20:30~22:30');
  });

  test('범위 글자는 언어마다 다릅니다', () => {
    expect(formatFocusRange(morning, 'Asia/Seoul', 'ja')).toBe('09:30〜11:30');
    expect(formatFocusRange(morning, 'Asia/Seoul', 'en')).toBe('09:30 to 11:30');
  });
});

describe('행운 항목', () => {
  test('색, 방향, 숫자, 낮과 밤의 시간입니다', () => {
    const { cards } = dailyFixture();
    expect(displayOf(dailyFixture()).lucky).toMatchObject([
      {
        ...{ variant: 'color', element: 'wood', value: '초록', name: ko.todayLuckyColorName },
        explain: cards.color.text.text,
      },
      { variant: 'direction', value: ko.direction8E, name: ko.todayLuckyDirectionName },
      { variant: 'number', value: '3', name: ko.todayLuckyNumberName },
      {
        ...{ variant: 'time', period: 'day', value: '15:30~17:30' },
        ...{ name: ko.todayLuckyTimeDayTitle, explain: cards.focusTime.text.text },
      },
      {
        ...{ variant: 'time', period: 'night', value: '01:30~03:30' },
        ...{ name: ko.todayLuckyTimeNightTitle, word: ko.todayLuckyTimeNightTonight },
        explain: cards.nightFocusTime?.text.text,
      },
    ]);
  });

  test('낮이 시작하기 전의 밤 칩은 전날 밤이고 새벽이라고 씁니다(D122 ⑦)', () => {
    const [previous] = dailyFixture().cards.previousNightFocusTime?.picks ?? [];
    if (!previous) throw new Error('전날 밤이 있는 fixture여야 합니다');
    expect(displayOf(dailyFixture(), { isBeforeDayStart: true }).lucky.at(-1)).toMatchObject({
      ...{ period: 'night', word: ko.todayLuckyTimeNightDawn },
      value: formatFocusRange(previous, 'Asia/Seoul', 'ko'),
      explain: dailyFixture().cards.previousNightFocusTime?.text.text,
    });
  });

  test('밤 카드가 없으면 밤 칩만 없습니다', () => {
    const daily = dailyWith(({ cards }) => delete cards.previousNightFocusTime);
    expect(displayOf(daily, { isBeforeDayStart: true }).lucky).toHaveLength(4);
    expect(displayOf(daily).lucky).toHaveLength(5);
  });

  test('구간이 둘인 옛 응답도 칩에는 첫 구간 하나입니다(D122 ⑤)', () => {
    const daily = dailyWith(({ cards: { focusTime } }) => {
      focusTime.picks.push(...focusTime.picks.map((pick) => ({ ...pick, start: pick.end })));
    });
    expect(displayOf(daily).lucky).toEqual(displayOf(dailyFixture()).lucky);
  });

  test('사전에 색 이름이 없으면 값을 그대로 씁니다', () => {
    const { lucky } = displayOf(dailyFixture(), { names: new GlossaryNames({}) });
    expect(lucky[0]?.value).toBe('wood');
  });

  test('방향 여덟의 이름은 서로 다릅니다', () => {
    const directions = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
    expect(new Set(directions.map((direction) => directionName(ko, direction))).size).toBe(8);
  });

  test('색이 둘인 날은 색 칩 하나에 둘째 색이 붙습니다(D119)', () => {
    const { cards } = dailyFixture('daily-pair-virtue');
    const { lucky } = displayOf(dailyFixture('daily-pair-virtue'));
    expect(lucky).toHaveLength(5);
    expect(lucky[0]).toMatchObject({
      ...{ value: '검정', element: 'water', explain: cards.color.text.text },
      second: { value: '노랑', element: 'earth', explain: cards.secondColor?.text.text },
    });
    expect(lucky[2]?.value).toBe(String(cards.number.number));
    expect(displayOf(dailyFixture()).lucky[0]).not.toHaveProperty('second');
  });
});

describe('날짜 머리', () => {
  test('음력은 윤달이면 윤달 틀이고, 응답에 없으면 없습니다', () => {
    const lunarOf = (lunar: Daily['lunar']) =>
      displayOf(
        dailyWith((daily) => {
          if (lunar) daily.lunar = lunar;
          else delete daily.lunar;
        }),
      ).lunar;
    expect(lunarOf({ month: 9, day: 3, isLeapMonth: false })).toBe('음력 9월 3일');
    expect(lunarOf({ month: 6, day: 1, isLeapMonth: true })).toBe('음력 윤6월 1일');
    expect(lunarOf(undefined)).toBeNull();
  });

  test.each([
    ['ko', '庚申(경신)일', '경신일'],
    ['en', '庚申 (Gyeong Sin) day', 'Gyeong Sin day'],
    ['ja', '庚申（かのえさる）日', 'かのえさる日'],
  ] as const)(
    '일진은 한자와 독음이고 스크린리더는 독음만 읽습니다(%s)',
    (language, shown, spoken) => {
      expect(displayOf(dailyFixture(), { language }).iljin).toEqual({ shown, spoken });
    },
  );

  test('날의 성격과 십성 묶음의 이름', () => {
    const display = displayOf(dailyFixture());
    expect(display.dayKind).toEqual({ kind: 'yongsin_day', label: ko.dayKindYongsinDay });
    expect(display.tenGodGroup).toEqual({
      ...{ glyph: '比', label: '비겁', termId: 'ten_god_group.bigyeop' },
    });
  });

  test('십성 묶음이 응답이나 사전에 없으면 없습니다', () => {
    const old = dailyWith((daily) => delete daily.dayStemTenGodGroup);
    expect(displayOf(old).tenGodGroup).toBeNull();
    expect(displayOf(dailyFixture(), { names: new GlossaryNames({}) }).tenGodGroup).toBeNull();
  });

  test('시간 모름은 응답의 안내로 압니다', () => {
    expect(displayOf(dailyFixture()).isTimeUnknown).toBe(false);
    const unknown = dailyWith((daily) => {
      daily.notices = [{ code: 'time_unknown', text: { segments: [] } }];
    });
    expect(displayOf(unknown).isTimeUnknown).toBe(true);
  });
});

describe('덕일(D124 ⑤, V119)', () => {
  const virtueKindsOf = (change: (daily: Daily) => void) =>
    displayOf(dailyWith(change, 'daily-pair-virtue')).virtues.map(({ kind }) => kind);

  test('덕일이 아닌 날은 비어 있습니다', () => {
    expect(displayOf(dailyFixture()).virtues).toEqual([]);
  });

  test('이름, 한자, 풀이와 근거의 id', () => {
    const daily = dailyFixture('daily-pair-virtue');
    const texts = daily.dayVirtues.map(({ text }) => text.text);
    expect(displayOf(daily).virtues).toEqual([
      {
        ...{ kind: 'cheondeok_day', label: ko.todayDateVirtueCheondeok, glyph: '德' },
        ...{ explain: texts[0], evidenceSlotId: 'explain.day_virtue#cheondeok_day' },
      },
      {
        ...{ kind: 'woldeok_day', label: ko.todayDateVirtueWoldeok, glyph: '德' },
        ...{ explain: texts[1], evidenceSlotId: 'explain.day_virtue#woldeok_day' },
      },
    ]);
  });

  test('응답의 순서와 상관없이 천덕일, 월덕일 순서입니다', () => {
    expect(virtueKindsOf(({ dayVirtues }) => dayVirtues.reverse())).toEqual([
      'cheondeok_day',
      'woldeok_day',
    ]);
  });

  test('모르는 덕은 건너뛰고 겹친 덕은 하나만 둡니다', () => {
    const kinds = virtueKindsOf((daily) => {
      const [first, last] = daily.dayVirtues;
      if (!first || !last) throw new Error('덕일이 둘인 fixture여야 합니다');
      daily.dayVirtues = [{ ...first, kind: 'samhap_day' as 'woldeok_day' }, last, last];
    });
    expect(kinds).toEqual(['woldeok_day']);
  });
});

describe('대표 태그와 보조 문장(D108, D112)', () => {
  const featuredOf = (...keys: string[]) =>
    dailyWith((daily) => {
      daily.tags.featured = keys.map(tag);
    });

  test('1순위 태그가 보조 문장의 태그입니다', () => {
    const daily = dailyFixture();
    const { featured, body } = displayOf(daily);
    expect(featured[0]).toEqual({ rank: 0, key: 'harmony', glyph: '合', label: '합' });
    expect(body).toEqual({
      ...{ text: daily.fortune.tag?.text, slot: 'daily.fortune.tag', tag: featured[0] },
    });
  });

  test('앞 둘만 보이고, 그리지 못한 태그는 빠져도 순번은 응답 순서입니다', () => {
    const { featured, body } = displayOf(featuredOf('yangin', 'harmony', 'cheoneul_gwiin'));
    expect(featured.map(({ rank, key }) => [rank, key])).toEqual([[1, 'harmony']]);
    expect(body).toMatchObject({ tag: null });
  });

  test('대표 태그가 없는 날에는 응답에 와도 보조 문장이 없습니다', () => {
    expect(displayOf(featuredOf())).toMatchObject({
      ...{ featured: [], hasNoFeatured: true, body: null },
    });
  });

  test('모두 그리지 못한 날은 대표 태그가 없는 날이 아닙니다', () => {
    expect(displayOf(featuredOf('not_in_table'))).toMatchObject({
      ...{ featured: [], hasNoFeatured: false, body: { tag: null } },
    });
  });

  test('보조 문장이 응답에 없으면 없습니다', () => {
    expect(displayOf(dailyWith(({ fortune }) => delete fortune.tag)).body).toBeNull();
  });

  test('그리지 못한 용어를 보고할 id로 줍니다(D76, A112)', () => {
    expect(todayDictionaryGapsOf(featuredOf('hwagae', 'yangin', 'harmony'), names)).toEqual([
      'tag.hwagae',
      'tag.yangin',
    ]);
    expect(todayDictionaryGapsOf(featuredOf('harmony'), new GlossaryNames({}))).toEqual([
      'tag.harmony',
      'ten_god_group.bigyeop',
    ]);
  });
});

describe('보이는 내용이 바뀌었는지는 값 전체로 견줍니다', () => {
  test('반응만 다르면 같은 값입니다', () => {
    const liked = dailyWith(({ fortune }) => {
      fortune.head.reaction = 'like';
    });
    expect(displayOf(liked)).toEqual(displayOf(dailyFixture()));
  });

  test.each<[string, (daily: Daily) => void]>([
    ['둘째 색', ({ cards }) => delete cards.secondColor],
    ['덕일', (daily) => daily.dayVirtues.pop()],
  ])('%s이 바뀌면 다른 값입니다', (_, change) => {
    const pair = 'daily-pair-virtue';
    expect(displayOf(dailyWith(change, pair))).not.toEqual(displayOf(dailyFixture(pair)));
  });
});
