import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import type { AppLanguage } from '@/core/l10n/messages';
import {
  LuckyCardRow,
  LuckyCardSkeleton,
  type LuckyItem,
} from '@/design/components/today/lucky-card';
import { haptics } from '@/design/interaction/haptics';
import type { ColorScheme } from '@/design/theme/theme';
import { darkColors, lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const color: LuckyItem = { variant: 'color', name: '행운 색', value: '파랑', element: 'water' };
const direction: LuckyItem = { variant: 'direction', name: '행운 방향', value: '동' };
const number: LuckyItem = { variant: 'number', name: '행운 숫자', value: '3' };
const day: LuckyItem = {
  variant: 'time',
  period: 'day',
  name: '낮의 길한 시간',
  value: '15:30~17:30',
};
const night: LuckyItem = {
  variant: 'time',
  period: 'night',
  name: '밤의 길한 시간',
  value: '01:30~03:30',
  word: '새벽',
};
const pair: LuckyItem = {
  variant: 'color',
  name: '행운 색',
  value: '검정',
  element: 'water',
  second: { element: 'earth', value: '노랑' },
};

type Open = (item: LuckyItem) => Promise<unknown> | undefined;
const show = (
  items: readonly LuckyItem[],
  onOpen?: Open,
  { scheme = 'light', language = 'ko' }: { scheme?: ColorScheme; language?: AppLanguage } = {},
) =>
  render(
    <DesignHarness scheme={scheme} language={language}>
      <LuckyCardRow items={items} {...(onOpen && { onOpen })} />
    </DesignHarness>,
  );
const borders = () => screen.getAllByTestId('lucky-chip-border').map(flatStyle);

beforeEach(() => {
  setFontScale(1);
});

test('칩은 높이 34 이상이고, 안쪽 여백 12, 표시와 값 사이 4입니다', async () => {
  await show([direction], jest.fn());
  expect(flatStyle(screen.getByRole('button'))).toMatchObject({
    minHeight: 34,
    paddingHorizontal: 12,
    gap: 4,
  });
});

test.each([
  ['light', colors],
  ['dark', darkColors],
] as const)('%s: 바탕은 bgSheet이고 테두리는 1px입니다', async (scheme, themed) => {
  await show([color, direction], jest.fn(), { scheme });
  for (const chip of screen.getAllByTestId('lucky-chip'))
    expect(flatStyle(chip).backgroundColor).toBe(themed.bgSheet);
  for (const border of borders())
    expect(border).toMatchObject({ borderWidth: 1, borderColor: themed.line });
});

test('앞의 표시는 색 견본, 나침반, 번호, 채운 해와 달입니다', async () => {
  await show([color, direction, number, day, night]);
  expect(flatStyle(screen.getByTestId('ohaeng-swatch', HIDDEN))).toMatchObject({
    width: 14,
    height: 14,
    backgroundColor: colors.ohaengWaterSwatch,
  });
  for (const icon of ['compass-regular', 'hash-regular', 'sun-fill', 'moon-fill'])
    expect(flatStyle(screen.getByTestId(`icon-${icon}`, HIDDEN)).width).toBe(16);
});

test('시간 값만 숫자 폭이 고르고, 큰 글자에서는 아이콘도 커집니다', async () => {
  setFontScale(2);
  await show([number, day]);
  expect(flatStyle(screen.getByText('15:30~17:30'))).toMatchObject({
    fontVariant: ['tabular-nums'],
  });
  expect(flatStyle(screen.getByText('3'))).not.toHaveProperty('fontVariant');
  expect(flatStyle(screen.getByTestId('icon-sun-fill', HIDDEN)).width).toBe(32);
});

test('항목 이름과 값을 읽고, 밤은 때 낱말을 사이에 넣습니다(V116)', async () => {
  await show([color, day, night], jest.fn());
  expect(
    screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel as string),
  ).toEqual(['행운 색, 파랑', '낮의 길한 시간, 15:30~17:30', '밤의 길한 시간, 새벽 01:30~03:30']);
});

test('누르면 그 항목을 열고 진동하지 않습니다', async () => {
  const onOpen = jest.fn();
  const vibrate = jest.spyOn(haptics, 'selection');
  await show([color, direction], onOpen);
  await fireEvent.press(screen.getByRole('button', { name: '행운 방향, 동' }));
  expect(onOpen.mock.calls).toEqual([[direction]]);
  expect(vibrate).not.toHaveBeenCalled();
});

test('시트가 열린 동안 누른 칩만 1.5 테두리입니다', async () => {
  let close: (value: unknown) => void = jest.fn();
  const closed = new Promise((resolve) => {
    close = resolve;
  });
  await show([day, night], () => closed);
  await fireEvent.press(screen.getByRole('button', { name: /밤의/ }));
  expect(borders()).toMatchObject([
    { borderWidth: 1 },
    { borderWidth: 1.5, borderColor: colors.actionPrimary },
  ]);
  await act(async () => {
    close(undefined);
    await closed;
  });
  expect(borders()).toMatchObject([{ borderWidth: 1 }, { borderWidth: 1 }]);
});

test('위아래로 44까지 눌리고, 줄이 그 여유 5를 배치에 담습니다', async () => {
  await show([color], jest.fn());
  expect(screen.getByRole('button').props.hitSlop).toEqual({ top: 5, bottom: 5 });
  expect(flatStyle(screen.getByTestId('lucky-row'))).toMatchObject({
    paddingVertical: 5,
    gap: 8,
    flexWrap: 'wrap',
  });
});

test('onOpen이 없으면 버튼이 아니고 같은 이름으로 읽습니다', async () => {
  await show([direction, pair]);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByLabelText('행운 방향, 동')).toBeOnTheScreen();
  expect(screen.getByLabelText('행운 색, 노랑, 2개 중 2번째')).toBeOnTheScreen();
});

describe('색이 둘인 날(D119, V114)', () => {
  test('알약 하나를 세로선으로 나눈 두 칸이고, 칸마다 44 이상입니다', async () => {
    await show([pair, number], jest.fn());
    const [chip] = screen.getAllByTestId('lucky-chip');
    expect(screen.getAllByTestId('lucky-chip')).toHaveLength(2);
    const halves = within(chip as never).getAllByRole('button');
    expect(halves).toHaveLength(2);
    for (const half of halves)
      expect(flatStyle(half)).toMatchObject({ minWidth: 44, paddingHorizontal: 12, gap: 4 });
    expect(flatStyle(screen.getByTestId('lucky-pair-divider'))).toMatchObject({
      width: 1,
      height: 18,
      backgroundColor: colors.line,
    });
  });

  test('어느 칸을 눌러도 같은 항목을 열고, 열림 테두리는 알약 하나입니다', async () => {
    const onOpen = jest.fn<Promise<unknown>, [LuckyItem]>(() => new Promise(() => undefined));
    await show([pair], onOpen);
    for (const half of screen.getAllByRole('button')) await fireEvent.press(half);
    expect(onOpen.mock.calls).toEqual([[pair], [pair]]);
    expect(borders()).toMatchObject([{ borderWidth: 1.5 }]);
  });

  test.each([
    ['ko', '행운 색, 검정, 2개 중 1번째', '행운 색, 노랑, 2개 중 2번째'],
    ['en', '행운 색, 검정, 1 of 2', '행운 색, 노랑, 2 of 2'],
    ['ja', '행운 색, 검정, 2つのうち1つ目', '행운 색, 노랑, 2つのうち2つ目'],
  ] as const)('%s: 칸의 순서까지 읽습니다', async (language, ...names) => {
    await show([pair], jest.fn(), { language });
    expect(
      screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel as string),
    ).toEqual(names);
  });
});

test('불러오는 중: 칩 셋, 하나만 보이는 화면은 하나', async () => {
  const widths = () =>
    screen.getAllByTestId('skeleton-bone', HIDDEN).map((bone) => flatStyle(bone).width);
  await render(
    <DesignHarness>
      <LuckyCardSkeleton />
    </DesignHarness>,
  );
  expect(widths()).toEqual([72, 56, 64]);
  await screen.unmount();
  await render(
    <DesignHarness>
      <LuckyCardSkeleton count={1} />
    </DesignHarness>,
  );
  expect(widths()).toEqual([72]);
});
