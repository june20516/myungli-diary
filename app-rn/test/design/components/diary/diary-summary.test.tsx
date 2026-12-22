import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import type { components } from '@/core/api/gen/schema';
import {
  DiarySummaryCard,
  DiarySummarySkeleton,
  skippedTagKeys,
} from '@/design/components/diary/diary-summary';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

const HIDDEN = { includeHiddenElements: true };
const names: Record<string, string> = {
  dohwa: '도화',
  yeokma: '역마',
  hwagae: '화개',
  gongmang: '공망',
};
const tagNameOf = ({ key }: Schemas['Tag']) => names[key];
const tag = (key: string, days: number): Schemas['TagCount'] => ({
  tag: { key, polarity: 'neutral' },
  days,
});

/** `days`는 용신, 귀인, 평범, 기신 순서입니다. 응답 순서는 정해져 있지 않아 일부러 섞습니다. */
const statsOf = ({
  entryCount = 23,
  days = [6, 3, 10, 4],
  topTags = [],
}: {
  entryCount?: number;
  days?: [number, number, number, number];
  topTags?: Schemas['TagCount'][];
} = {}): Schemas['DiaryStats'] => ({
  entryCount,
  dayKinds: [
    { dayKind: 'gisin_day', days: days[3] },
    { dayKind: 'yongsin_day', days: days[0] },
    { dayKind: 'ordinary_day', days: days[2] },
    { dayKind: 'gwiin_day', days: days[1] },
  ],
  topTags,
});
const show = (
  stats: Schemas['DiaryStats'],
  onTagPress: ComponentProps<typeof DiarySummaryCard>['onTagPress'] = () => undefined,
) =>
  render(
    <DesignHarness>
      <DiarySummaryCard stats={stats} tagNameOf={tagNameOf} onTagPress={onTagPress} />
    </DesignHarness>,
  );
const tagNames = () =>
  screen.queryAllByRole('button').map(({ props }) => props.accessibilityLabel as string);

beforeEach(() => {
  setFontScale(1);
});

describe('날의 성격 막대', () => {
  test('가장 큰 수에 대한 비율이고 용신, 귀인, 평범, 기신 순서와 색입니다', async () => {
    await show(statsOf());
    expect(screen.getAllByTestId('bar-fill').map(flatStyle)).toMatchObject([
      { width: '60%', height: 8, backgroundColor: colors.badgeGoodBg },
      { width: '30%', backgroundColor: colors.badgeGwiinFg },
      { width: '100%', backgroundColor: colors.badgeOrdinaryBorder },
      { width: '40%', backgroundColor: colors.badgeGisinFg },
    ]);
    for (const track of screen.getAllByTestId('bar-track')) {
      expect(flatStyle(track).backgroundColor).toBe(colors.bgBase);
    }
  });

  test('이름과 수를 한 덩어리로 읽습니다', async () => {
    await show(statsOf());
    for (const label of ['용신의 날 6', '귀인의 날 3', '평범한 날 10', '기신의 날 4']) {
      expect(screen.getByLabelText(label)).toBeOnTheScreen();
    }
  });

  test('수가 0이면 바탕만 그리고, 모두 0이어도 그립니다', async () => {
    await show(statsOf({ days: [0, 5, 0, 5] }));
    expect(screen.getAllByTestId('bar-track')).toHaveLength(4);
    expect(screen.getAllByTestId('bar-fill')).toHaveLength(2);
    await show(statsOf({ days: [0, 0, 0, 0] }));
    expect(screen.getAllByTestId('bar-track')).toHaveLength(4);
    expect(screen.queryByTestId('bar-fill')).toBeNull();
  });
});

test('편수는 28 굵은 고정폭이고 단위와 함께 읽습니다', async () => {
  await show(statsOf({ entryCount: 28 }));
  expect(flatStyle(screen.getByText('28'))).toMatchObject({
    fontSize: 28,
    fontFamily: 'Pretendard-Bold',
    fontVariant: ['tabular-nums'],
  });
  expect(screen.getByLabelText('28 편')).toBeOnTheScreen();
});

describe('기록이 적을 때', () => {
  test('다섯 편부터 막대를 그립니다', async () => {
    await show(statsOf({ entryCount: 5 }));
    expect(screen.getAllByTestId('bar-track')).toHaveLength(4);
    expect(screen.queryByText(/몇 편 더/)).toBeNull();
  });

  test('네 편이면 막대 대신 안내를 두고 태그는 그대로입니다', async () => {
    await show(statsOf({ entryCount: 4, topTags: [tag('dohwa', 2)] }));
    expect(
      screen.getByText('일기가 몇 편 더 쌓이면 내 기록을 돌아볼 수 있어요.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('쓴 날의 성격')).toBeNull();
    expect(screen.queryByTestId('bar-track')).toBeNull();
    expect(tagNames()).toEqual(['도화 2']);
  });

  test('0편에 태그도 없으면 안내만 둡니다', async () => {
    await show(statsOf({ entryCount: 0, days: [0, 0, 0, 0] }));
    expect(screen.getByLabelText('0 편')).toBeOnTheScreen();
    expect(screen.queryByText('자주 붙은 태그')).toBeNull();
  });
});

describe('자주 붙은 태그', () => {
  test('수가 많은 순으로 셋까지입니다', async () => {
    const topTags = [tag('dohwa', 2), tag('gongmang', 9), tag('yeokma', 5), tag('hwagae', 3)];
    await show(statsOf({ topTags }));
    expect(tagNames()).toEqual(['공망 9', '역마 5', '화개 3']);
  });

  test('수가 같으면 받은 순서입니다', async () => {
    const topTags = [tag('yeokma', 3), tag('dohwa', 3), tag('hwagae', 3), tag('gongmang', 3)];
    await show(statsOf({ topTags }));
    expect(tagNames()).toEqual(['역마 3', '도화 3', '화개 3']);
  });

  test('누르면 그 태그를 줍니다', async () => {
    const onTagPress = jest.fn();
    await show(statsOf({ topTags: [tag('dohwa', 4)] }), onTagPress);
    await fireEvent.press(screen.getByRole('button', { name: '도화 4' }));
    expect(onTagPress).toHaveBeenCalledWith({ key: 'dohwa', polarity: 'neutral' });
  });

  test('이름이나 한자를 모르는 태그는 건너뛰고, 남는 것이 없으면 머리도 없습니다', async () => {
    const stats = statsOf({ topTags: [tag('unknown_key', 9), tag('dohwa', 2)] });
    await show(stats);
    expect(tagNames()).toEqual(['도화 2']);
    expect(skippedTagKeys(stats, tagNameOf)).toEqual(['unknown_key']);
    await show(statsOf({ topTags: [tag('unknown_key', 9)] }));
    expect(screen.queryByText('자주 붙은 태그')).toBeNull();
  });
});

test('글자는 1.3배까지만 커집니다. 안의 태그도 같습니다', async () => {
  setFontScale(2);
  await show(statsOf({ entryCount: 28, topTags: [tag('dohwa', 4)] }));
  expect(flatStyle(screen.getByText('28'))).toMatchObject({ fontSize: 28 * 1.3 });
  expect(flatStyle(screen.getByText('도화'))).toMatchObject({ fontSize: 13 * 1.3 });
});

test('불러오는 중에는 머리 글자가 바로 보이고 스크린리더는 읽지 않습니다', async () => {
  await render(
    <DesignHarness>
      <DiarySummarySkeleton />
    </DesignHarness>,
  );
  expect(screen.getByText('쓴 날의 성격', HIDDEN)).toBeOnTheScreen();
  expect(screen.getByText('자주 붙은 태그', HIDDEN)).toBeOnTheScreen();
  expect(screen.queryByText('쓴 날의 성격')).toBeNull();
  // 편수 하나, 막대 넷, 태그 셋입니다.
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(8);
});
