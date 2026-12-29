import { render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  type BirthHour,
  BirthInfoRow,
  BirthInfoRowSkeleton,
} from '@/design/components/saju/birth-info-row';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (hour: BirthHour | null = { glyph: '未', name: '미시', time: '오후 2:30' }) =>
  render(
    <DesignHarness>
      <BirthInfoRow calendar="양력" date="1990.5.15" hour={hour} gender="남성" />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('날짜, 시진, 성별 세 칸이고 칸 앞마다 구분선이 있습니다', async () => {
  await show();
  const cells = screen.getAllByTestId('birth-info-cell', HIDDEN);
  const expected = [['양력', '1990.5.15'], ['未', '미시', '오후 2:30'], ['남성']];
  expect(cells).toHaveLength(3);
  cells.forEach((cell, index) => {
    for (const text of expected[index] ?? [])
      expect(within(cell).getByText(text, HIDDEN)).toBeTruthy();
    expect(flatStyle(within(cell).getByTestId('birth-info-divider', HIDDEN))).toMatchObject({
      width: 1,
      height: 16,
      marginHorizontal: 12,
      backgroundColor: colors.line,
    });
  });
});

test('줄 앞의 구분선은 밀어 자르고, 칸은 쪼개지지 않고 통째로 내려갑니다', async () => {
  await show();
  const [cell] = screen.getAllByTestId('birth-info-cell', HIDDEN);
  const cells = cell?.parent;
  expect(flatStyle(cells as never)).toMatchObject({
    flexWrap: 'wrap',
    rowGap: 8,
    marginStart: -25,
  });
  expect(flatStyle(cells?.parent as never)).toMatchObject({ overflow: 'hidden' });
  // 폭보다 넓은 칸은 글자를 말줄임합니다.
  expect(flatStyle(cell as never).maxWidth).toBe('100%');
  expect(screen.getByText('1990.5.15', HIDDEN).props.numberOfLines).toBe(1);
});

test('시간을 모르면 시진 칸에 성별과 같은 알약 하나를 둡니다', async () => {
  await show(null);
  expect(screen.queryByTestId('hanja-tag-pill', HIDDEN)).toBeNull();
  const pills = screen.getAllByTestId('birth-info-pill', HIDDEN);
  expect(pills).toHaveLength(2);
  expect(within(pills[0] as never).getByText('모름', HIDDEN)).toBeTruthy();
  expect(screen.getByLabelText('양력 1990.5.15, 모름, 남성')).toBeOnTheScreen();
});

test('달력과 날짜, 시진과 시간, 성별을 한 번에 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('양력 1990.5.15, 미시 오후 2:30, 남성')).toBeOnTheScreen();
  expect(screen.queryByText('1990.5.15')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

test('글자는 1.3배에서 멈춥니다', async () => {
  setFontScale(2);
  await show();
  expect(flatStyle(screen.getByText('1990.5.15', HIDDEN))).toMatchObject({ fontSize: 13 * 1.3 });
});

test('불러오는 중: 70% 폭의 글줄 하나', async () => {
  await render(
    <DesignHarness>
      <BirthInfoRowSkeleton />
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByTestId('skeleton-bone', HIDDEN)).width).toBe('70%');
});
