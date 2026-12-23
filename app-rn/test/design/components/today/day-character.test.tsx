import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureWidths } from '../../../support/measure-layout';

import { DayCharacter, DayCharacterSkeleton } from '@/design/components/today/day-character';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const reason = { segments: [{ text: '巳월의 기운이 ' }, { text: '나를 돕는 날이에요.' }] };

const show = (props: Partial<ComponentProps<typeof DayCharacter>> = {}) =>
  render(
    <DesignHarness>
      <DayCharacter kind="yongsin_day" label="좋은 날" {...props} />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
  measureWidths(20);
});

test('배지는 높이 26 이상이고 날의 성격마다 색이 다릅니다', async () => {
  const badge = () => flatStyle(screen.getByTestId('day-character-badge', HIDDEN));
  await show();
  expect(badge()).toMatchObject({ minHeight: 26, backgroundColor: colors.badgeGoodBg });
  for (const [kind, backgroundColor] of [
    ['gwiin_day', colors.badgeGwiinBg],
    ['gisin_day', colors.badgeGisinBg],
    ['ordinary_day', undefined],
  ] as const) {
    await screen.unmount();
    await show({ kind });
    expect(badge().backgroundColor).toBe(backgroundColor);
  }
  // 평범한 날만 바탕 없이 테두리입니다.
  expect(flatStyle(screen.getByTestId('day-character-border', HIDDEN))).toMatchObject({
    borderWidth: 1,
    borderColor: colors.badgeOrdinaryBorder,
  });
});

test('배지와 이유를 한 번에 읽고, 근거 진입점은 따로 읽고 누릅니다', async () => {
  const onPress = jest.fn();
  await show({
    reason,

    evidence: { subject: '총운', onPress },
  });
  expect(screen.getByLabelText('좋은 날, 巳월의 기운이 나를 돕는 날이에요.')).toBeOnTheScreen();
  expect(screen.queryByText('좋은 날')).toBeNull();
  expect(screen.getByTestId('day-character-reason')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: '총운 근거 보기' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('이유가 없거나 비면 줄이 없고 배지만 읽습니다', async () => {
  await show({ reason: { segments: [] } });
  expect(screen.getByLabelText('좋은 날')).toBeOnTheScreen();
  expect(screen.queryByTestId('day-character-reason')).toBeNull();
});

test('불러오는 중: 배지와 이유 한 줄', async () => {
  await render(
    <DesignHarness>
      <DayCharacterSkeleton />
    </DesignHarness>,
  );
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN).map(flatStyle);
  expect(bones).toMatchObject([{ width: 72, height: 26 }, { width: '80%' }]);
});
