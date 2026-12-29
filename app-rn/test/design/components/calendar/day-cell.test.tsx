import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { TextStyle } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import { measureWidths } from '../../../support/measure-layout';

import { calendarDate } from '@/core/clock/calendar-date';
import {
  dayCell,
  DayCell,
  type DayCellData,
  type DayCellProps,
  type DayLuck,
} from '@/design/components/calendar/day-cell';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import type { ColorScheme } from '@/design/theme/theme';
import { darkColors, lightColors as colors } from '@/design/tokens/gen/tokens';

const LABEL = '10월 11일 일요일, 음력 9.1';

interface Options extends Partial<Omit<DayCellProps, 'data'>> {
  data?: Partial<DayCellData>;
  scheme?: ColorScheme;
  prefs?: Partial<MotionPrefs>;
}

const cell = ({ data, scheme = 'light', prefs = {}, ...props }: Options = {}) => (
  <DesignHarness scheme={scheme} prefs={prefs}>
    <DayCell
      data={{ date: calendarDate(2026, 10, 11), label: LABEL, lunar: '9.1', ...data }}
      onPress={jest.fn()}
      {...props}
    />
  </DesignHarness>
);
const show = (options?: Options) => render(cell(options));
const numberStyle = (): TextStyle =>
  flatStyle(within(screen.getByTestId('day-number')).getByText('11'));

beforeEach(() => {
  setFontScale(1);
});

test('길흉 바탕, 일기 도장, 오늘 윤곽, 숫자, 밑줄, 일정 점의 차례로 겹칩니다', async () => {
  await show({
    data: { luck: 'good', hasDiary: true, hasEvent: true },
    isToday: true,
    isSelected: true,
  });
  const layers = screen
    .getAllByTestId(/^(day-luck|seal-soft|seal-outline|day-number|day-underline|day-event-dot)$/)
    .map(({ props }) => String(props.testID));
  expect(layers).toEqual([
    'day-luck',
    'seal-soft',
    'seal-outline',
    'day-number',
    'day-underline',
    'day-event-dot',
  ]);
});

test.each([
  ['light', colors],
  ['dark', darkColors],
] as const)('%s: 무난한 날과 받지 못한 날은 바탕을 채우지 않습니다', async (scheme, tokens) => {
  const fills: Partial<Record<DayLuck, string>> = {
    great: tokens.calendarLevelGreat,
    good: tokens.calendarLevelGood,
    caution: tokens.calendarLevelCaution,
  };
  await show({ scheme });
  expect(screen.queryByTestId('day-luck')).toBeNull();
  for (const luck of ['great', 'good', 'caution'] as const) {
    await screen.rerender(cell({ scheme, data: { luck } }));
    expect(flatStyle(screen.getByTestId('day-luck')).backgroundColor).toBe(fills[luck]);
  }
  await screen.rerender(cell({ scheme, data: { luck: 'neutral' } }));
  expect(screen.queryByTestId('day-luck')).toBeNull();
});

test('고른 날은 숫자가 굵어지고, 일기 도장 위에서는 한 단계 진합니다(V24)', async () => {
  await show();
  expect(numberStyle()).toMatchObject({ color: colors.textPrimary });
  await screen.rerender(cell({ isSelected: true }));
  expect(numberStyle()).toMatchObject({
    color: colors.actionPrimary,
    fontFamily: 'Pretendard-Bold',
  });
  await screen.rerender(cell({ isSelected: true, data: { hasDiary: true } }));
  expect(numberStyle()).toMatchObject({ color: colors.sealOnSoft, fontFamily: 'Pretendard-Bold' });
  // 고르지 않은 일기 쓴 날은 본문색입니다.
  await screen.rerender(cell({ data: { hasDiary: true } }));
  expect(numberStyle()).toMatchObject({ color: colors.textPrimary });
});

describe('고른 날의 밑줄', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const underline = () => animatedStyle(screen.getByTestId('day-underline'));
  const scaleX = () =>
    (underline().transform as unknown as Record<string, number>[]).find((step) => 'scaleX' in step)
      ?.scaleX;

  test('처음부터 고른 칸은 다 자란 채로 시작합니다', async () => {
    await show({ isSelected: true });
    expect(underline()).toMatchObject({
      width: dayCell.underline.width,
      height: dayCell.underline.height,
      backgroundColor: colors.actionPrimary,
    });
    expect(scaleX()).toBe(1);
  });

  test('고르면 가운데에서 자랍니다', async () => {
    await show();
    expect(screen.queryByTestId('day-underline')).toBeNull();
    await screen.rerender(cell({ isSelected: true }));
    await advanceTime(100);
    expect(scaleX()).toBeGreaterThan(0);
    expect(scaleX()).toBeLessThan(1);
    await advanceTime(500);
    expect(scaleX()).toBe(1);
  });

  test('동작 줄이기에서는 투명도만 바뀝니다', async () => {
    const prefs = { reduceMotion: true };
    await show({ prefs });
    await screen.rerender(cell({ prefs, isSelected: true }));
    await advanceTime(100);
    expect(underline().opacity).toBeGreaterThan(0);
    expect(underline().opacity).toBeLessThan(1);
    expect(scaleX()).toBe(1);
  });
});

test('절기는 굵게, 칸보다 길면 폭에 맞춰 줄입니다. 음력이 없으면 비웁니다', async () => {
  measureWidths(40, 80);
  await show();
  expect(flatStyle(screen.getByText('9.1'))).toMatchObject({
    fontSize: dayCell.lunarFontSize,
    color: colors.textSecondary,
    fontFamily: 'Pretendard-Medium',
  });
  await screen.rerender(cell({ data: { lunar: 'Grain in Ear', isSolarTerm: true } }));
  const term = screen.getByText('Grain in Ear');
  expect(flatStyle(term)).toMatchObject({ fontFamily: 'Pretendard-Bold' });
  expect(term.parent && flatStyle(term.parent)).toMatchObject({ transform: [{ scale: 0.5 }] });
  await screen.rerender(cell({ data: { lunar: undefined } }));
  expect(screen.queryByText('9.1')).toBeNull();
});

test('바깥 달 날짜는 숫자가 흐리고 길흉을 채우지 않습니다', async () => {
  await show({ data: { luck: 'good' }, isOutsideMonth: true });
  expect(screen.queryByTestId('day-luck')).toBeNull();
  expect(flatStyle(screen.getByTestId('day-number')).opacity).toBe(0.35);
});

test('누르면 부르고, 읽는 이름과 고름을 알립니다', async () => {
  const onPress = jest.fn();
  await show({ onPress, isSelected: true });
  const day = screen.getByRole('cell', { name: LABEL, selected: true });
  await fireEvent.press(day);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('누를 수 없는 날은 흐린 숫자이고 꺼짐으로 읽습니다', async () => {
  await show({ onPress: undefined });
  expect(screen.getByLabelText(LABEL)).toBeDisabled();
  expect(numberStyle().color).toBe(colors.disabledFg);
});

test('글자는 1.3배에서 멈추고, 칸은 그 글자가 들어갈 만큼만 커집니다(V36)', async () => {
  await show();
  const { fontSize = 0 } = numberStyle();
  expect(flatStyle(screen.getByLabelText(LABEL)).height).toBe(dayCell.height);
  await screen.unmount();
  setFontScale(2);
  await show();
  expect(numberStyle().fontSize).toBeCloseTo(fontSize * 1.3);
});
