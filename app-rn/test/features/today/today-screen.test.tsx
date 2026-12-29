import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { dailyFixture, glossaryFixture } from '../../support/account-data';
import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  setFontScale,
} from '../../support/design-harness';
import { measureWidths } from '../../support/measure-layout';

import type { CalendarDate } from '@/core/clock/calendar-date';
import { fixedClock } from '@/core/clock/clock';
import { ClockProvider } from '@/core/clock/clock-context';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { ExplainContent } from '@/features/depth/model/depth-content';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { createReactions } from '@/features/today/application/reactions';
import { TodayScreen } from '@/features/today/presentation/today-screen';
import { TodayTimeBand } from '@/features/today/presentation/today-time-band';

const { ko } = messagesByLanguage;
const TODAY = '2026-10-13' as CalendarDate;
const names = new GlossaryNames(glossaryFixture());

type Daily = ReturnType<typeof dailyFixture>;

function exitsOf() {
  const opened = () => Promise.resolve();
  return {
    explain: jest.fn<Promise<unknown>, [ExplainContent]>(opened),
    evidence: jest.fn(opened),
    tag: jest.fn(opened),
    sharePreview: jest.fn(opened),
    daySheet: jest.fn(opened),
    writeDiary: jest.fn(),
    viewDiary: jest.fn(),
  };
}

const reactions = createReactions({
  repository: {
    setReaction: () => Promise.resolve(),
    patchCachedReaction: () => Promise.resolve(),
  },
  cacheKeyOf: () => null,
  reporter: { record: () => undefined, setUser: () => undefined, breadcrumb: () => undefined },
});

const screenOf = (daily: Daily | undefined, exits = exitsOf()) => (
  <DesignHarness>
    <ClockProvider
      clock={fixedClock(new Date('2026-10-13T12:00:00+09:00'))}
      profileTimezone="Asia/Seoul"
      deviceTimezone={() => null}
      onUnknownTimezone={() => undefined}
    >
      <TodayScreen
        date={TODAY}
        state={{
          data: daily && {
            ...{ date: TODAY, names, diaries: [] },
            view: { response: daily, stale: false, fromCache: false, cacheKey: null, epoch: 0 },
          },
          error: null,
          isFetching: daily === undefined,
        }}
        onRetry={() => undefined}
        {...{ reactions, exits, schedule: null }}
      />
    </ClockProvider>
  </DesignHarness>
);

async function open(daily: Daily = dailyFixture()) {
  const exits = exitsOf();
  await render(screenOf(daily, exits));
  await advanceTime(500);
  return { daily, exits, explained: () => exits.explain.mock.lastCall?.[0] };
}
const pressNamed = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  measureWidths(40);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('총운', () => {
  const inSlot = (slot: string) => within(screen.getByTestId(slot));

  test('결정 태그는 그 용어의 뜻을 열고, 같은 태그를 머리로 넘깁니다', async () => {
    const { explained } = await open();
    await fireEvent.press(inSlot('today.character.label').getByRole('button'));
    expect(explained()).toMatchObject({ kind: 'term', termId: 'day_kind.yongsin_day' });
    expect(explained()).toHaveProperty('head');
    expect(explained()).not.toHaveProperty('origin');
    await fireEvent.press(inSlot('today.ten-god.label').getByRole('button'));
    expect(explained()).toMatchObject({ termId: 'ten_god_group.bigyeop' });
  });

  test('문장 안의 용어는 그 문장을 출처로 넘깁니다', async () => {
    const { daily, explained } = await open();
    await fireEvent.press(inSlot('today.fortune.head').getByRole('button', { name: /비겁/ }));
    expect(explained()).toEqual({
      ...{ kind: 'term', termId: 'ten_god_group.bigyeop' },
      origin: { slotId: 'daily.fortune.head', subject: { kind: 'daily', opened: daily } },
    });
  });

  test.each([
    ['today.fortune.head', 'daily.fortune.head', 2],
    ['today.fortune.body', 'daily.fortune.tag', 1],
  ])('%s의 근거는 문장과 그 문장을 정한 태그를 넘깁니다', async (slot, slotId, tagCount) => {
    const { daily, exits } = await open();
    await fireEvent.press(inSlot(slot).getByRole('button', { name: / 근거 보기$/ }));
    const { head, tag } = daily.fortune;
    expect(exits.evidence).toHaveBeenCalledWith({
      origin: { slotId, subject: { kind: 'daily', opened: daily } },
      tags: Array(tagCount).fill(expect.anything()),
      sentence: (slotId === head.slot ? head : tag)?.text,
    });
  });

  test('빈 문장은 자리째 없습니다', async () => {
    const daily = dailyFixture();
    daily.fortune.head.text = { segments: [] };
    if (daily.fortune.tag) daily.fortune.tag.text = { segments: [] };
    await open(daily);
    expect(screen.queryByTestId('today.fortune.head')).toBeNull();
    expect(screen.queryByTestId('today.fortune.support')).toBeNull();
    expect(screen.queryByTestId('today.reaction.label')).toBeNull();
  });
});

test('대표 태그는 응답 순서로 사주 기운 시트를 엽니다(A113)', async () => {
  const { daily, exits } = await open();
  await fireEvent.press(
    within(screen.getByTestId('today.featured')).getByRole('button', { name: '비겁이 많은 날' }),
  );
  expect(exits.tag).toHaveBeenCalledWith(
    expect.objectContaining({ daily, tag: expect.objectContaining({ rank: 1 }) as unknown }),
  );
});

describe('행운 칩의 시트(V117, V118)', () => {
  test('색은 그 카드의 근거를 넘깁니다', async () => {
    const { daily, explained } = await open();
    await pressNamed(/^행운 색/);
    expect(explained()).toEqual({
      ...{ kind: 'sentence', title: ko.todayLuckyColorName, body: daily.cards.color.text.text },
      origin: { slotId: 'daily.color#color', subject: { kind: 'daily', opened: daily } },
    });
  });

  test.each([/^행운 방향/, /^행운 숫자/])('%s에는 근거와 띠가 없습니다', async (name) => {
    const { explained } = await open();
    await pressNamed(name);
    expect(Object.keys(explained() ?? {})).toEqual(['kind', 'title', 'body']);
  });

  test.each([
    [/^낮의/, 'day', 'daily.focus_time#focusTime'],
    [/^밤의/, 'night', 'daily.focus_time#nightFocusTime'],
  ] as const)('%s 시간은 띠와 그 카드의 근거를 넘깁니다', async (name, opened, slotId) => {
    const { daily, explained } = await open();
    await pressNamed(name);
    expect(explained()).toMatchObject({
      origin: { slotId },
      attachment: { type: TodayTimeBand, props: { daily, names, opened, isBeforeDayStart: false } },
      attachmentGap: 20,
    });
  });

  test('색이 둘인 날은 어느 칸을 눌러도 두 색 시트입니다(D119)', async () => {
    const { daily, exits } = await open(dailyFixture('daily-pair-virtue'));
    for (const half of screen.getAllByRole('button', { name: /^행운 색/ })) {
      await fireEvent.press(half);
    }
    const [first, second] = exits.explain.mock.calls.map(([content]) => content);
    expect(second).toEqual(first);
    expect(first).toMatchObject({
      ...{ kind: 'colorPair', intro: ko.todayLuckyColorPairIntro },
      colors: [
        {
          ...{ element: 'water', body: daily.cards.color.text.text },
          ...{ bodySlotId: 'today.lucky-color.body', origin: { slotId: 'daily.color#color' } },
        },
        {
          ...{ element: 'earth', body: daily.cards.secondColor?.text.text },
          bodySlotId: 'today.lucky-color.second.body',
          origin: { slotId: 'daily.color#secondColor' },
        },
      ],
    });
  });
});

test('덕일은 그날 문장의 풀이와 근거를 넘깁니다(V119)', async () => {
  const { daily, explained } = await open(dailyFixture('daily-pair-virtue'));
  await pressNamed(ko.todayDateVirtueWoldeok);
  expect(explained()).toEqual({
    ...{ kind: 'sentence', title: ko.todayDateVirtueWoldeok, body: daily.dayVirtues[1]?.text.text },
    origin: {
      slotId: 'explain.day_virtue#woldeok_day',
      subject: { kind: 'daily', opened: daily },
    },
  });
});

describe('새 응답이 오면', () => {
  const opacity = () => animatedStyle(screen.getByTestId('today.content')).opacity;

  test.each<[string, (daily: Daily) => void, boolean]>([
    ['보이지 않는 값만 바뀌면 그대로', (daily) => (daily.evidenceAccess = 'unlocked'), false],
    ['날의 성격이 바뀌면 스밈', (daily) => (daily.dayKind = 'ordinary_day'), true],
    ['반응할 수 있는지가 바뀌면 스밈', ({ fortune }) => (fortune.head.reactable = false), true],
  ])('%s', async (_, change, seeps) => {
    await open();
    expect(opacity()).toBe(1);
    const daily = dailyFixture();
    change(daily);
    await screen.rerender(screenOf(daily));
    await act(() => jest.advanceTimersByTimeAsync(40));
    if (seeps) expect(opacity()).toBeLessThan(1);
    else expect(opacity()).toBe(1);
    await advanceTime(1000);
    expect(opacity()).toBe(1);
  });
});

test('일본어 응답을 글자 3배로도 그립니다', async () => {
  setFontScale(3);
  await open(dailyFixture('store-ja'));
  expect(screen.getByTestId('today.fortune.head')).toBeTruthy();
});
