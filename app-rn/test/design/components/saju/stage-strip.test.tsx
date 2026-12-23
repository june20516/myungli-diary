import { render, screen, within } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import {
  stageOrder,
  StageStrip,
  StageStripSkeleton,
  type TwelveStage,
} from '@/design/components/saju/stage-strip';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
type Positions = ComponentProps<typeof StageStrip>['positions'];

const names: Record<TwelveStage, string> = {
  jangsaeng: '장생',
  mokyok: '목욕',
  gwandae: '관대',
  geonrok: '건록',
  jewang: '제왕',
  soe: '쇠',
  byeong: '병',
  sa: '사',
  myo: '묘',
  jeol: '절',
  tae: '태',
  yang: '양',
};
const haneul: Positions = { month: 'jangsaeng', year: 'mokyok', hour: 'gwandae', day: 'yang' };

/** 트랙은 334라 칸이 26이고, 이름은 `nameWidth`입니다. */
const TRACK = 334;
const show = async (positions: Positions, nameWidth = 20) => {
  // 트랙을 먼저 재고, 이름 열둘을 잽니다.
  measureBoxes({ width: TRACK }, ...stageOrder.map(() => ({ width: nameWidth })));
  await render(
    <DesignHarness>
      <StageStrip positions={positions} stageNames={names} />
    </DesignHarness>,
  );
};
const nameOf = (stage: TwelveStage) => flatStyle(screen.getByTestId(`stage-name-${stage}`, HIDDEN));
const markersOf = (stage: TwelveStage) =>
  flatStyle(screen.getByTestId(`stage-markers-${stage}`, HIDDEN));

beforeEach(() => {
  setFontScale(1);
});

test('열두 칸은 높이 6이고 내 자리만 채웁니다', async () => {
  await show(haneul);
  const cells = screen.getAllByTestId(/^stage-cell-/, HIDDEN);
  expect(cells.map(({ props }) => props.testID as string)).toEqual(
    stageOrder.map((stage) => `stage-cell-${stage}`),
  );
  const mine = Object.values(haneul).map((stage) => `stage-cell-${stage}`);
  for (const cell of cells) {
    expect(flatStyle(cell)).toMatchObject({
      height: 6,
      backgroundColor: mine.includes(cell.props.testID as string)
        ? colors.actionPrimary
        : colors.line,
    });
  }
});

test('내 자리 칸 위 가운데에 기둥의 한 글자를 둔 원이 있습니다', async () => {
  await show(haneul);
  for (const [position, letter] of [
    ['hour', '시'],
    ['day', '일'],
    ['month', '월'],
    ['year', '연'],
  ] as const) {
    const marker = screen.getByTestId(`stage-marker-${position}`, HIDDEN);
    expect(flatStyle(marker)).toMatchObject({ width: 18, height: 18 });
    expect(within(marker).getByText(letter, HIDDEN)).toBeTruthy();
  }
  // 관대는 세 번째 칸: 2 × 28 + 13 - 9
  expect(markersOf('gwandae').left).toBe(60);
});

test('같은 단계의 자리들은 시, 일, 월, 연 순서로 나란하고 트랙 끝을 넘지 않습니다', async () => {
  const all = (stage: TwelveStage) => ({ hour: stage, day: stage, month: stage, year: stage });
  await show(all('jangsaeng'));
  expect(markersOf('jangsaeng')).toMatchObject({ left: 0, gap: 2 });
  const order = within(screen.getByTestId('stage-markers-jangsaeng', HIDDEN))
    .getAllByTestId(/^stage-marker-/, HIDDEN)
    .map(({ props }) => props.testID as string);
  expect(order).toEqual(['hour', 'day', 'month', 'year'].map((name) => `stage-marker-${name}`));
  await screen.unmount();
  await show(all('yang'));
  // 원 넷과 사이 셋은 78
  expect(markersOf('yang').left).toBe(TRACK - 78);
});

test('내 자리가 있는 단계만 띠의 순서로 읽습니다', async () => {
  await show(haneul);
  expect(
    screen.getByRole('image', { name: '장생, 월주 / 목욕, 연주 / 관대, 시주 / 양, 일주' }),
  ).toBeOnTheScreen();
  await screen.unmount();
  await show({ year: 'tae', hour: 'tae' });
  expect(screen.getByRole('image', { name: '태, 시주, 연주' })).toBeOnTheScreen();
});

test('이름이 칸에 들면 모두 보이고, 넘치면 내 자리만 보입니다', async () => {
  await show({ day: 'yang' });
  expect(stageOrder.map((stage) => nameOf(stage).opacity)).toEqual(Array(12).fill(1));
  await screen.unmount();
  await show({ day: 'yang' }, 60);
  expect(stageOrder.filter((stage) => nameOf(stage).opacity === 1)).toEqual(['yang']);
});

test('넘치는 이름도 트랙 끝을 넘지 않습니다', async () => {
  await show({ month: 'jangsaeng', day: 'yang' }, 60);
  expect(nameOf('jangsaeng').left).toBe(0);
  expect(nameOf('yang').left).toBe(TRACK - 60);
});

test('태어난 시간을 모르면 시주 표시가 없습니다', async () => {
  await show({ day: 'yang' });
  expect(screen.queryByTestId('stage-marker-hour', HIDDEN)).toBeNull();
  expect(screen.getByTestId('stage-marker-day', HIDDEN)).toBeTruthy();
});

test('불러오는 중: 높이 6의 뼈', async () => {
  await render(
    <DesignHarness>
      <StageStripSkeleton />
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByTestId('skeleton-bone', HIDDEN)).height).toBe(6);
});
