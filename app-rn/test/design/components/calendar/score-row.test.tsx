import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DesignHarness, flatStyle } from '../../../support/design-harness';

import {
  RuleScoreRow,
  scoreRow,
  ScoreRowSkeleton,
  VerdictScoreRow,
} from '@/design/components/calendar/score-row';
import type { SheetPress } from '@/design/elements/open-ring';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (children: ReactNode) => render(<DesignHarness>{children}</DesignHarness>);
const showVerdict = (score: number, onTagPress?: SheetPress) =>
  show(
    <VerdictScoreRow
      glyph="用"
      name="용신의 날"
      meaning="나를 돕는 기운이 든 날"
      score={score}
      onTagPress={onTagPress}
    />,
  );
const signs = () => screen.getAllByText(/^[+\u2212]$/, HIDDEN).map(({ children }) => children[0]);
const dotColors = () =>
  screen.getAllByTestId('score-dot', HIDDEN).map((dot) => flatStyle(dot).backgroundColor);

test.each([
  [2, ['+'], 2, colors.badgeGoodBg],
  [3, ['+'], 3, colors.badgeGoodBg],
  [4, ['+', '+'], 3, colors.badgeGoodBg],
  [-1, ['\u2212'], 1, colors.textSecondary],
  [-5, ['\u2212', '+'], 3, colors.textSecondary],
])('점수 %i의 부호와 점', async (score, expectedSigns, dots, color) => {
  await showVerdict(score);
  expect(signs()).toEqual(expectedSigns);
  expect(dotColors()).toEqual(Array.from({ length: dots }, () => color));
});

test('태그를 누를 수 있으면 줄 전체와 태그를 따로 읽습니다', async () => {
  const onTagPress = jest.fn();
  await showVerdict(2, onTagPress);
  expect(
    screen.getByLabelText('용신의 날, 나를 돕는 기운이 든 날, 좋은 쪽으로 2'),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: '용신의 날' }));
  expect(onTagPress).toHaveBeenCalledTimes(1);
});

test('누를 수 없으면 한 덩어리로 읽습니다. 뜻은 두 줄까지입니다', async () => {
  await showVerdict(-3);
  expect(
    screen.getByLabelText('용신의 날, 나를 돕는 기운이 든 날, 조심할 쪽으로 3'),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByLabelText('용신의 날')).toBeNull();
  expect(screen.getByText('나를 돕는 기운이 든 날', HIDDEN).props.numberOfLines).toBe(2);
});

test('색 규칙 표의 줄은 최소 높이가 없고, 읽는 개수는 보이는 점과 같습니다', async () => {
  await show(<RuleScoreRow glyph="用" name="용신의 날" score={4} />);
  const row = screen.getByLabelText('용신의 날, 좋은 쪽으로 3');
  expect(flatStyle(row)).toMatchObject({ paddingVertical: 8 });
  expect(flatStyle(row).minHeight).toBeUndefined();
});

test('불러오는 중 자리도 줄 높이가 같습니다', async () => {
  await show(<ScoreRowSkeleton />);
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN);
  expect(bones).toHaveLength(3);
  const row = bones[0]?.parent;
  expect(scoreRow.minHeight).toBe(48);
  expect(row && flatStyle(row).minHeight).toBe(scoreRow.minHeight);
});
