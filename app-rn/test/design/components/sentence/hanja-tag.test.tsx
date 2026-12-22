import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DesignHarness, flatStyle } from '../../../support/design-harness';

import {
  DayKindTag,
  HanjaTag,
  type HanjaTagProps,
  HanjaTagSkeleton,
  hanjaTagSizes,
} from '@/design/components/sentence/hanja-tag';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (props: Partial<HanjaTagProps> = {}) =>
  render(
    <DesignHarness>
      <HanjaTag {...{ glyph: '比', label: '비겁', ...props }} />
    </DesignHarness>,
  );

test('이름과 수만 읽고 한자는 글자 배율을 따르지 않습니다', async () => {
  await show({ trailing: '12일' });
  expect(screen.getByLabelText('비겁 12일')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  expect(flatStyle(screen.getByText('比'))).toMatchObject({
    fontSize: hanjaTagSizes.regular.glyphFont,
  });
  expect(screen.getByText('비겁').props.numberOfLines).toBe(1);
  expect(flatStyle(screen.getByText('12일'))).toMatchObject({ color: colors.textSecondary });
});

test('누르면 시트를 열고, 열린 동안 고른 테두리를 두릅니다(V129)', async () => {
  let close = () => undefined as unknown;
  const onPress = jest.fn(() => new Promise<void>((resolve) => (close = resolve)));
  await show({ onPress });
  const tag = screen.getByRole('button', { name: '비겁' });
  expect(tag.props.hitSlop).toEqual({ top: 7, bottom: 7 });
  await fireEvent.press(tag);
  expect(flatStyle(screen.getByTestId('hanja-tag-ring'))).toMatchObject({
    borderWidth: 1.5,
    borderColor: colors.actionPrimary,
  });
  await act(async () => {
    close();
    await Promise.resolve();
  });
  expect(screen.queryByTestId('hanja-tag-ring')).toBeNull();
});

test('고른 태그의 테두리는 톤 테두리를 대신합니다', async () => {
  await show({ variant: 'selected', tone: 'ordinary_day' });
  expect(flatStyle(screen.getByTestId('hanja-tag-ring')).borderColor).toBe(colors.actionPrimary);
});

test('강조한 용신의 날은 한자를 알약 바탕색으로 그립니다(V78)', async () => {
  await render(
    <DesignHarness>
      <DayKindTag kind="yongsin_day" variant="emphasis" label="용신의 날" />
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByText('用'))).toMatchObject({ color: colors.badgeGoodBg });
  expect(flatStyle(screen.getByText('용신의 날'))).toMatchObject({ color: colors.badgeGoodFg });
});

test('모르는 간지 글자는 용어 색으로 그립니다', async () => {
  await show({ variant: 'ganji', glyph: '龍' });
  expect(flatStyle(screen.getByTestId('hanja-tag-pill')).backgroundColor).toBe(colors.termBg);
});

test('불러오는 중 자리는 64 x 30입니다', async () => {
  await render(
    <DesignHarness>
      <HanjaTagSkeleton />
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByTestId('skeleton-bone', HIDDEN))).toMatchObject({
    width: 64,
    height: 30,
  });
});
