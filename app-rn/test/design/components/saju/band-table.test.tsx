import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import {
  type BandKind,
  BandTable,
  BandTableSkeleton,
  type BandValues,
} from '@/design/components/saju/band-table';
import type { LuckLabel } from '@/design/components/saju/luck-label';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const onBandPress = jest.fn<undefined, [BandKind]>();
const onShinsal = jest.fn();

const shinsalOf = (text: string): LuckLabel => ({
  text,
  onPress: () => {
    onShinsal(text);
    return undefined;
  },
});
const values = (name: string, shinsal = [`${name}-신살`]): BandValues => ({
  hiddenStems: [
    {
      element: 'wood',
      hanja: '乙',
      spoken: '乙 을',
      tenGod: { text: `${name}-정재`, onPress: () => undefined },
    },
    { element: 'water', hanja: '癸', spoken: '癸 계' },
  ],
  twelveStage: { text: `${name}-운성` },
  shinsal: shinsal.map(shinsalOf),
});
const show = ({
  hour = values('시주'),
  dayShinsal,
}: { hour?: BandValues | null; dayShinsal?: string[] } = {}) =>
  render(
    <DesignHarness>
      <BandTable
        columns={{
          hour,
          day: values('일주', dayShinsal),
          month: values('월주'),
          year: values('연주'),
        }}
        onBandPress={onBandPress}
      />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
  measureBoxes({ width: 336, height: 16 });
  onBandPress.mockClear();
  onShinsal.mockClear();
});

test('기둥은 시, 일, 월, 연 순서이고 일주만 강조합니다', async () => {
  await show();
  const [first, ...rest] = ['시주', '일주', '월주', '연주'].map((name) => screen.getByText(name));
  const headers = first?.parent?.parent?.children;
  expect(headers).toEqual([first, ...rest].map((name) => name?.parent));
  expect(flatStyle(screen.getByText('일주'))).toMatchObject({ color: colors.actionPrimary });
  expect(flatStyle(screen.getByText('월주'))).toMatchObject({ color: colors.textSecondary });
  expect(screen.getAllByTestId('me-tag', HIDDEN)).toHaveLength(1);
  expect(flatStyle(screen.getByTestId('highlight-current')).backgroundColor).toBe(
    colors.highlightBg,
  );
});

test('열 구분선과 일주 바탕은 표 전체에 깔리고, 띠 이름 줄이 흰 바탕으로 덮습니다', async () => {
  await show();
  const lines = screen.getAllByTestId('column-line');
  // 시주의 앞은 표의 끝이고, 일주의 앞은 바탕이 덮습니다.
  expect(lines.map((line) => flatStyle(line).borderStartWidth)).toEqual([undefined, 0.5, 0.5]);
  expect(flatStyle(lines[1]?.parent as never)).toMatchObject({
    position: 'absolute',
    top: 0,
    bottom: 0,
  });
  const headers = screen.getAllByTestId('band-header');
  expect(headers).toHaveLength(3);
  for (const header of headers) {
    expect(flatStyle(header)).toMatchObject({
      backgroundColor: colors.bgSheet,
      borderTopWidth: 0.5,
      borderBottomWidth: 0.5,
      borderColor: colors.line,
    });
  }
});

test('띠 이름을 누르면 그 띠를 알립니다', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: '12운성 뜻 보기' }));
  await fireEvent.press(screen.getByRole('button', { name: '신살 뜻 보기' }));
  expect(onBandPress.mock.calls).toEqual([['twelveStages'], ['shinsal']]);
});

test('지장간은 칩과 십성을 쌓고, 칩 대신 한자와 독음을 읽습니다', async () => {
  await show();
  expect(screen.getAllByTestId('stem-chip', HIDDEN)).toHaveLength(8);
  expect(screen.getAllByLabelText('乙 을')).toHaveLength(4);
  expect(screen.queryByText('乙')).toBeNull();
  expect(screen.getByRole('button', { name: '시주-정재 뜻 보기' })).toBeOnTheScreen();
});

test('칸마다 띠와 기둥의 이름을 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('만세력 표')).toBeOnTheScreen();
  expect(screen.getByLabelText('지장간, 연주')).toBeOnTheScreen();
  expect(screen.getByLabelText('신살, 일주')).toBeOnTheScreen();
});

test('누를 수 없는 12운성은 칸 이름과 한 번에 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('12운성, 시주, 시주-운성').props.accessible).toBe(true);
  expect(screen.queryByLabelText('12운성, 시주')).toBeNull();
});

test('값이 없는 칸은 첫 줄 가운데의 짧은 선이고 "없음"으로 읽습니다(V101)', async () => {
  await show({ dayShinsal: [] });
  const cell = screen.getByLabelText('신살, 일주, 없음');
  expect(flatStyle(cell)).toMatchObject({ height: 16, justifyContent: 'center' });
  expect(flatStyle(within(cell).getByTestId('empty-line'))).toMatchObject({
    width: 12,
    height: 1,
    backgroundColor: colors.textSecondary,
  });
});

test('태어난 시간을 모르면 시주는 이름만 있고 모두 빈 칸입니다', async () => {
  await show({ hour: null });
  expect(screen.getByText('시주')).toBeOnTheScreen();
  expect(screen.queryByLabelText('시주-정재 뜻 보기')).toBeNull();
  // 지장간의 빈 칸은 칩 높이입니다.
  expect(screen.getAllByTestId('empty-cell').map((cell) => flatStyle(cell).height)).toEqual([
    22, 16, 16,
  ]);
});

test('신살은 모두 쌓고, 넓힌 누름이 이웃의 글자를 덮지 않습니다(V121)', async () => {
  const names = ['월덕귀인', '괴강', '십악대패', '화개', '과숙', '암록'];
  await show({ dayShinsal: names });
  const chips = names.map((name) => screen.getByRole('button', { name: `${name} 뜻 보기` }));
  // 칩 높이는 16이고, 사이의 틈 4는 아래 칩이 받습니다.
  expect(chips.map(({ props }) => props.hitSlop as unknown)).toEqual([
    { top: 14, bottom: 0 },
    ...Array<unknown>(4).fill({ top: 4, bottom: 0 }),
    { top: 4, bottom: 14 },
  ]);
  for (const chip of chips) await fireEvent.press(chip);
  expect(onShinsal.mock.calls.flat()).toEqual(names);
});

test('글자는 1.3배에서 멈춥니다', async () => {
  setFontScale(2);
  await show();
  expect(flatStyle(screen.getByText('월주'))).toMatchObject({ fontSize: 12 * 1.3 });
});

test('불러오는 중: 기둥과 띠 이름은 바로, 칸은 칩 모양 뼈', async () => {
  await render(
    <DesignHarness>
      <BandTableSkeleton />
    </DesignHarness>,
  );
  expect(screen.getByText('시주')).toBeOnTheScreen();
  expect(screen.getAllByTestId('band-header')).toHaveLength(3);
  expect(screen.getByTestId('highlight-current')).toBeOnTheScreen();
  // 지장간은 칩과 라벨 둘, 나머지는 라벨 하나: (2 + 1 + 1) × 4
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(16);
  expect(screen.queryByTestId('stem-chip', HIDDEN)).toBeNull();
});
