import { render, screen, within } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureWidths } from '../../../support/measure-layout';

import { TimeBand, type TimeBandCell, tickRows } from '@/design/components/today/time-band';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
type Props = ComponentProps<typeof TimeBand>;

const cellsOf = (labels: string, period: 'day' | 'night', chosen: number): TimeBandCell[] =>
  Array.from(labels, (label, index) => ({ label, period, isChosen: index === chosen }));
const dayCells = cellsOf('진사오미신유술', 'day', 4);
const nightCells = cellsOf('해자축인묘', 'night', 2);

const WIDTH = 312;
/** 재는 차례: 지금 꼬리표, 칸 줄, 시작, 끝, 경계 눈금. */
const TAG_WIDTH = 60;
const show = async (props: Partial<Props> = {}) => {
  await render(
    <DesignHarness>
      <TimeBand
        cells={[...dayCells, ...nightCells]}
        opened="day"
        headNames={{ day: '낮', night: '밤' }}
        now={{ fraction: 0.5, label: '지금 19:30' }}
        ticks={{
          start: { time: '07:30' },
          boundary: { time: '21:30' },
          end: { time: '07:30', dayWord: '내일' },
        }}
        {...props}
      />
    </DesignHarness>,
  );
};
const styleOf = (testID: string) => flatStyle(screen.getByTestId(testID, HIDDEN));

beforeEach(() => {
  setFontScale(1);
  measureWidths(TAG_WIDTH, WIDTH, 30, 50, 30);
});

test('열두 칸은 폭이 같고, 낮은 토, 밤은 수의 색입니다', async () => {
  await show();
  const cells = screen.getAllByTestId('time-band-cell', HIDDEN);
  expect(cells).toHaveLength(12);
  // 칸에 여백이나 테두리가 있으면 폭이 고르지 않습니다.
  for (const cell of cells) {
    expect(flatStyle(cell)).toMatchObject({ flex: 1, minHeight: 30 });
    expect(flatStyle(cell)).not.toHaveProperty('padding');
    expect(flatStyle(cell)).not.toHaveProperty('borderWidth');
  }
  const fills = screen.getAllByTestId('time-band-fill', HIDDEN).map(flatStyle);
  expect(fills[0]?.backgroundColor).toBe(colors.ohaengEarthBg);
  expect(fills[11]?.backgroundColor).toBe(colors.ohaengWaterBg);
});

test('고른 시진은 고리를 두르고, 시트를 연 칩의 칸이 더 굵습니다(V124)', async () => {
  await show();
  expect(styleOf('time-band-ring-opened')).toMatchObject({
    borderWidth: 2,
    borderColor: colors.actionPrimary,
    backgroundColor: colors.bgSheet,
  });
  expect(styleOf('time-band-ring-other')).toMatchObject({
    borderWidth: 1,
    borderColor: colors.textSecondary,
  });
  // 고리와 틈만큼 안쪽을 채웁니다.
  const fills = screen.getAllByTestId('time-band-fill', HIDDEN).map(flatStyle);
  expect(fills[4]).toMatchObject({ inset: 4, borderRadius: 0 });
  expect(fills[9]).toMatchObject({ inset: 3, borderRadius: 1 });
  expect(fills[3]).toMatchObject({ inset: 0, borderRadius: 4 });
});

test('밤 칩으로 열면 밤의 칸이 굵은 고리입니다', async () => {
  await show({ opened: 'night' });
  const cellOf = (ring: string) =>
    screen.getByTestId(`time-band-ring-${ring}`, HIDDEN).parent as never;
  expect(within(cellOf('opened')).getByText('축', HIDDEN)).toBeTruthy();
  expect(within(cellOf('other')).getByText('신', HIDDEN)).toBeTruthy();
});

test('머리는 앞의 칸부터 놓고 칸 수만큼 넓습니다', async () => {
  await show({ cells: [...nightCells, ...dayCells] });
  const heads = screen.getAllByTestId(/^time-band-head-/, HIDDEN);
  expect(heads.map(({ props }) => props.testID as string)).toEqual([
    'time-band-head-night',
    'time-band-head-day',
  ]);
  expect(heads.map((head) => flatStyle(head).flex)).toEqual([5, 7]);
});

test('지금 줄은 시각에 비례한 자리에서 칸 위아래로 6 넘칩니다', async () => {
  await show();
  expect(styleOf('time-band-now-line')).toMatchObject({
    left: WIDTH / 2 - 1,
    width: 2,
    top: -6,
    bottom: -6,
  });
  expect(styleOf('time-band-now-tag')).toMatchObject({
    left: (WIDTH - TAG_WIDTH) / 2,
    bottom: '100%',
    marginBottom: 6,
  });
});

test('띠의 끝에서는 꼬리표만 안쪽으로 밀립니다', async () => {
  await show({ now: { fraction: 0.98, label: '지금 07:00' } });
  expect(styleOf('time-band-now-tag').left).toBe(WIDTH - TAG_WIDTH);
  expect(styleOf('time-band-now-line').left).toBeCloseTo(WIDTH * 0.98 - 1);
});

test('지금이 띠 밖이면 줄과 꼬리표가 없습니다', async () => {
  measureWidths(WIDTH, 30, 50, 30);
  await show({ now: undefined });
  expect(screen.queryByTestId('time-band-now-line', HIDDEN)).toBeNull();
  expect(screen.queryByTestId('time-band-now-tag', HIDDEN)).toBeNull();
});

test('머리 아래 간격은 16이고, 큰 글자에서 꼬리표가 닿을 때만 늘어납니다', async () => {
  const gap = () =>
    flatStyle(screen.getByTestId('time-band-head-day', HIDDEN).parent as never).marginBottom;
  await show();
  expect(gap()).toBe(16);
  await screen.unmount();
  setFontScale(1.3);
  await show();
  expect(gap()).toBeGreaterThan(16);
});

test('눈금은 시작은 왼쪽, 끝은 오른쪽, 경계는 가운데입니다', async () => {
  await show();
  expect(styleOf('time-band-tick-start')).toMatchObject({ left: 0, top: 0 });
  expect(styleOf('time-band-tick-end')).toMatchObject({ left: WIDTH - 50, top: 0 });
  expect(styleOf('time-band-tick-boundary')).toMatchObject({ left: (WIDTH * 7) / 12 - 15, top: 0 });
});

test('가까운 눈금은 시작, 끝, 경계 순서로 놓고 아랫줄로 내립니다(V126)', () => {
  const start = { left: 0, right: 30 };
  const end = { left: 262, right: 312 };
  expect(tickRows([start, end, { left: 167, right: 197 }])).toEqual([0, 0, 0]);
  expect(tickRows([start, end, { left: 230, right: 255 }])).toEqual([0, 0, 1]);
  // 꼭 8 떨어지면 같은 줄입니다.
  expect(tickRows([start, end, { left: 38, right: 60 }])).toEqual([0, 0, 0]);
});

test('글자는 1.3배까지만 커집니다(V126)', async () => {
  const sizeAt = async (scale: number) => {
    setFontScale(scale);
    await show();
    const { fontSize } = flatStyle(screen.getByText('21:30', HIDDEN)) as { fontSize?: number };
    await screen.unmount();
    return fontSize;
  };
  expect(await sizeAt(2)).toBe(await sizeAt(1.3));
});

test('스크린리더에서는 숨깁니다', async () => {
  await show();
  for (const text of ['낮', '밤', '진', '지금 19:30', '21:30'])
    expect(screen.queryByText(text)).toBeNull();
});
