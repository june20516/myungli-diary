import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import {
  type DaeunPillar,
  DaeunTable,
  DaeunTableSkeleton,
  initialOffset,
  type SeunPillar,
} from '@/design/components/saju/daeun-table';
import type { LuckLabel } from '@/design/components/saju/luck-label';

const HIDDEN = { includeHiddenElements: true };
const pillar = {
  stem: { element: 'metal', hanja: '庚' },
  branch: { element: 'water', hanja: '子' },
} as const;
const onTerm = jest.fn();
const term = (text: string): LuckLabel => ({
  text,
  onPress: () => {
    onTerm(text);
    return undefined;
  },
});

const daeun: DaeunPillar[] = Array.from({ length: 9 }, (_, i) => ({
  age: 4 + i * 10,
  startYear: 1993 + i * 10,
  pillar,
  labels: {
    tenGod: term(`천간${String(i)}`),
    branchTenGod: term(`지지${String(i)}`),
    twelveStage: { text: '양' },
  },
  spoken: {
    age: `대운 ${String(4 + i * 10)}세부터`,
    ganji: '庚 경, 子 자',
    startYear: `${String(1993 + i * 10)}년`,
  },
}));
const seun: SeunPillar[] = Array.from({ length: 10 }, (_, i) => ({
  year: 2023 + i,
  pillar,
  tenGod: term(`세운${String(2023 + i)}`),
  spoken: { year: `${String(2023 + i)}년`, ganji: '庚 경, 子 자' },
}));

const show = (currentIndex: number | undefined = 3, thisYear = 2026) =>
  render(
    <DesignHarness>
      <DaeunTable daeun={daeun} seun={seun} currentIndex={currentIndex} thisYear={thisYear} />
    </DesignHarness>,
  );
const rows = () => screen.getAllByTestId('luck-row');
const row = (index: 0 | 1) => within(rows()[index] as never);

beforeEach(() => {
  setFontScale(1);
  measureBoxes({ width: 360, height: 16 });
  onTerm.mockClear();
});

test('두 줄마다 제목과 설명이 있고, 흰 카드 안에서 따로 넘깁니다', async () => {
  await show();
  for (const text of [
    '대운',
    '10년마다 바뀌는 큰 흐름이에요.',
    '세운',
    '해마다 들어오는 기운이에요.',
  ])
    expect(screen.getByText(text)).toBeOnTheScreen();
  expect(rows()).toHaveLength(2);
  expect(row(0).getByLabelText('대운').props.accessible).toBe(true);
  expect(flatStyle(row(0).getByLabelText('대운').parent as never)).toMatchObject({
    gap: 4,
    paddingHorizontal: 12,
  });
});

test('지금 대운과 올해 세운만 강조합니다', async () => {
  await show();
  for (const [index, top] of [
    [0, '34'],
    [1, '2026'],
  ] as const) {
    const highlights = row(index).getAllByTestId('highlight-current');
    expect(highlights).toHaveLength(1);
    expect(within(highlights[0] as never).getByText(top, HIDDEN)).toBeTruthy();
  }
});

test('세운에는 천간 십성만 있습니다', async () => {
  await show();
  expect(row(0).getAllByTestId('label-row-twelveStage')).toHaveLength(9);
  expect(row(1).getAllByTestId('label-row-tenGod')).toHaveLength(10);
  expect(row(1).queryByTestId('label-row-branchTenGod')).toBeNull();
  expect(row(1).queryByTestId('label-row-twelveStage')).toBeNull();
});

test('같은 줄의 라벨 자리는 가장 높은 라벨에 맞춥니다', async () => {
  // 라벨마다 낱말과 라벨을 차례로 잽니다. 세 번째 라벨만 두 줄입니다.
  const heights = [16, 16, 16, 16, 16, 32];
  measureBoxes(...heights.map((height) => ({ width: 360, height })));
  await show();
  const minHeights = row(1)
    .getAllByTestId('label-row-tenGod')
    .map((slot) => flatStyle(slot).minHeight);
  expect(new Set(minHeights)).toEqual(new Set([32]));
});

test('처음에는 지금 기둥이 줄 가운데에 오고, 다시 그려도 그대로입니다', async () => {
  await show(4, 2027);
  // 12 + 4 × 56 + 26 - 180
  expect(rows()[0]?.props.contentOffset).toEqual({ x: 82, y: 0 });
  const { contentOffset } = rows()[1]?.props as { contentOffset: unknown };
  await screen.rerender(
    <DesignHarness>
      <DaeunTable daeun={daeun} seun={seun} currentIndex={8} thisYear={2027} />
    </DesignHarness>,
  );
  expect(rows()[0]?.props.contentOffset).toEqual({ x: 82, y: 0 });
  expect(rows()[1]?.props.contentOffset).toBe(contentOffset);
});

test('처음 위치는 넘길 수 있는 범위 안이고, 지금 기둥이 없으면 처음입니다', () => {
  const row = { count: 9, viewport: 360 };
  expect(initialOffset({ ...row, current: 0 })).toBe(0);
  expect(initialOffset({ ...row, current: 8 })).toBe(12 * 2 + 9 * 56 - 4 - 360);
  expect(initialOffset({ ...row, current: -1 })).toBe(0);
  expect(initialOffset({ count: 3, viewport: 360, current: 2 })).toBe(0);
});

test('라벨을 누르면 그 라벨의 풀이를 엽니다', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: '천간3 뜻 보기' }));
  await fireEvent.press(screen.getByRole('button', { name: '세운2026 뜻 보기' }));
  expect(onTerm.mock.calls).toEqual([['천간3'], ['세운2026']]);
});

test('묶음 이름에는 누를 수 없는 라벨만 넣어 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('대운 34세부터, 庚 경, 子 자, 양, 2023년, 지금')).toBeOnTheScreen();
  expect(screen.getByLabelText('2026년, 庚 경, 子 자, 올해')).toBeOnTheScreen();
});

test('기둥의 글자만 1.3배에서 멈춥니다', async () => {
  setFontScale(2);
  await show();
  expect(flatStyle(screen.getByText('1993', HIDDEN))).toMatchObject({ fontSize: 13 * 1.3 });
  expect(flatStyle(screen.getByText('해마다 들어오는 기운이에요.'))).toMatchObject({
    fontSize: 24,
  });
});

test('불러오는 중: 제목은 바로, 보이는 폭만큼 기둥 뼈', async () => {
  await render(
    <DesignHarness>
      <DaeunTableSkeleton />
    </DesignHarness>,
  );
  expect(screen.getByText('세운')).toBeOnTheScreen();
  // (360 - 24 + 4) / 56 = 6개씩 두 줄
  expect(screen.getAllByTestId('luck-pillar-skeleton')).toHaveLength(12);
  expect(screen.queryByTestId('tag-slot', HIDDEN)).toBeNull();
});
