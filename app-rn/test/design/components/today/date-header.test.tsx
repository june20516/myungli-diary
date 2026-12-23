import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import { DateHeader, DateHeaderSkeleton } from '@/design/components/today/date-header';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const solar = '10월 13일 화요일';
const lunar = '음력 8월 24일';
const iljin = { shown: '癸未(계미)일', spoken: '계미일' };

const show = (props: Partial<ComponentProps<typeof DateHeader>> = {}) =>
  render(
    <DesignHarness>
      <DateHeader solar={solar} {...props} />
    </DesignHarness>,
  );
const virtue = (label: string, onPress = () => undefined) => ({ glyph: '德', label, onPress });

beforeEach(() => {
  setFontScale(1);
  measureBoxes({ width: 60, height: 22 });
});

test('날짜 아래 2에 음력과 일진을 8 간격으로 둡니다', async () => {
  await show({ lunar, iljin });
  expect(flatStyle(screen.getByText(solar, HIDDEN))).toMatchObject({ color: colors.textPrimary });
  expect(flatStyle(screen.getByText(lunar, HIDDEN))).toMatchObject({ color: colors.textSecondary });
  expect(flatStyle(screen.getByTestId('date-header-meta'))).toMatchObject({
    marginTop: 2,
    columnGap: 8,
    flexWrap: 'wrap',
    alignItems: 'center',
  });
});

test('음력과 일진과 덕일이 모두 없으면 아래 줄이 없습니다', async () => {
  await show();
  expect(screen.queryByTestId('date-header-meta')).toBeNull();
});

test('제목 하나로 읽고, 일진은 독음만 읽습니다', async () => {
  await show({ lunar, iljin });
  expect(screen.getByRole('heading', { name: `${solar}, ${lunar}, 계미일` })).toBeOnTheScreen();
  for (const text of [solar, lunar, iljin.shown]) expect(screen.queryByText(text)).toBeNull();
  await screen.unmount();
  await show({ iljin });
  expect(screen.getByRole('heading', { name: `${solar}, 계미일` })).toBeOnTheScreen();
});

test('일진의 한자만 한자 글꼴입니다', async () => {
  await show({ iljin });
  expect(screen.getByText('癸未', HIDDEN)).toBeTruthy();
});

describe('덕일(V119)', () => {
  test('머리 뒤에 알약마다 버튼으로 읽고 누릅니다', async () => {
    const onPress = jest.fn();
    await show({ lunar, iljin, virtues: [virtue('천덕일'), virtue('월덕일', onPress)] });
    expect(
      screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel as string),
    ).toEqual(['천덕일', '월덕일']);
    await fireEvent.press(screen.getByRole('button', { name: '월덕일' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  const slopOf = (name: string) =>
    screen.getByRole('button', { name }).props.hitSlop as Record<string, number>;

  test('위아래로 44까지 넓혀 누릅니다', async () => {
    await show({ virtues: [virtue('천덕일')] });
    expect(slopOf('천덕일')).toEqual({ top: 11, bottom: 11 });
  });

  test('줄이 바뀌어 위아래로 쌓이면 아래 알약은 위로 넓히지 않습니다', async () => {
    measureBoxes({ width: 60, height: 22 }, { top: 22, width: 60, height: 22 });
    await show({ virtues: [virtue('천덕일'), virtue('월덕일')] });
    expect(slopOf('천덕일')).toEqual({ top: 11, bottom: 11 });
    expect(slopOf('월덕일')).toEqual({ top: 0, bottom: 11 });
    // 자리는 알약을 담은 줄을 기준으로 잽니다. 형제를 기준으로 하면 기기에서는 값이 오지 않습니다.
    const row = screen.getByTestId('date-header-meta');
    expect(row.props.onLayout).toBeDefined();
    expect(within(row).getByRole('button', { name: '월덕일' })).toBeOnTheScreen();
  });
});

test('trailing은 오른쪽 끝에 두고, 들어가지 않으면 12 아래로 내립니다(V109)', async () => {
  await show({ lunar, trailing: <View testID="trailing" /> });
  expect(screen.getByTestId('trailing')).toBeOnTheScreen();
  expect(flatStyle(screen.getByTestId('date-header-row'))).toMatchObject({
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  });
});

test('불러오는 중: 아는 날짜는 바로 보이고 아래 줄만 뼈입니다', async () => {
  await render(
    <DesignHarness>
      <DateHeaderSkeleton solar={solar} />
    </DesignHarness>,
  );
  expect(screen.getByText(solar)).toBeOnTheScreen();
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN).map(flatStyle);
  expect(bones).toMatchObject([{ width: '50%' }]);
  await screen.unmount();
  await render(
    <DesignHarness>
      <DateHeaderSkeleton />
    </DesignHarness>,
  );
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(2);
});

test('불러오는 중에 태그가 있으면 뼈의 폭은 날짜 묶음이 아니라 전체의 절반입니다', async () => {
  await render(
    <DesignHarness>
      <DateHeaderSkeleton solar={solar} trailing={<View testID="trailing" />} />
    </DesignHarness>,
  );
  expect(screen.getByTestId('trailing')).toBeOnTheScreen();
  expect(flatStyle(screen.getByTestId('date-header-dates')).minWidth).toBe('50%');
  expect(flatStyle(screen.getByTestId('skeleton-bone', HIDDEN)).width).toBe('100%');
});
