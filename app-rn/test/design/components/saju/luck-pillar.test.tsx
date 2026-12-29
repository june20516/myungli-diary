import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import {
  type LuckGanji,
  LuckPillarColumn,
  type LuckPillarColumnProps,
  LuckPillarCompact,
  LuckPillarSkeleton,
} from '@/design/components/saju/luck-pillar';
import { tagEdgeOf } from '@/design/components/saju/tag-slot';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const ganji: LuckGanji = {
  stem: { element: 'wood', hanja: '甲' },
  branch: { element: 'fire', hanja: '午' },
};
const onLabelHeight = jest.fn();
const noop = () => undefined;

const column = (props: Partial<LuckPillarColumnProps> = {}) =>
  render(
    <DesignHarness>
      <LuckPillarColumn
        pillar={ganji}
        top="10"
        labels={{ tenGod: { text: '비견', onPress: noop } }}
        isCurrent={false}
        currentTag="지금"
        tagEdge="none"
        spoken="10세, 갑오"
        rowHeights={{ tenGod: 32 }}
        onLabelHeight={onLabelHeight}
        {...props}
      />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
  measureBoxes({ width: 20, height: 16 });
  onLabelHeight.mockClear();
});

describe('column', () => {
  test('지금이면 강조 바탕이 칸을 덮고, 위 글자가 굵고, 꼬리표는 바탕 밖에 있습니다', async () => {
    await column({ isCurrent: true });
    const highlight = screen.getByTestId('highlight-current');
    expect(flatStyle(highlight)).toMatchObject({
      backgroundColor: colors.highlightBg,
      borderRadius: 12,
      padding: 4,
    });
    expect(within(highlight).getAllByTestId('ohaeng-cell', HIDDEN)).toHaveLength(2);
    expect(within(highlight).queryByText('지금', HIDDEN)).toBeNull();
    expect(flatStyle(screen.getByText('10', HIDDEN))).toMatchObject({
      color: colors.actionPrimary,
    });
    expect(flatStyle(screen.getByText('지금', HIDDEN).parent?.parent ?? highlight).opacity).toBe(1);
  });

  test('큰 글자에서 칸은 기둥 안쪽 폭까지만 넓어지고 높이는 그대로 커집니다', async () => {
    setFontScale(1.3);
    await column();
    for (const cell of screen.getAllByTestId('ohaeng-cell', HIDDEN)) {
      expect(flatStyle(cell)).toMatchObject({ maxWidth: 44, height: 52 });
    }
  });

  test('지금이 아니면 바탕이 없고 꼬리표는 자리만 남깁니다', async () => {
    await column();
    expect(screen.queryByTestId('highlight-current')).toBeNull();
    expect(flatStyle(screen.getByTestId('tag-slot', HIDDEN)).width).toBe(52);
    expect(flatStyle(screen.getByText('지금', HIDDEN).parent?.parent as never).opacity).toBe(0);
    expect(flatStyle(screen.getByText('10', HIDDEN))).toMatchObject({
      color: colors.textSecondary,
    });
  });

  test.each([
    { edge: 'none', room: { marginHorizontal: -28, alignItems: 'center' } },
    { edge: 'start', room: { marginEnd: -56, alignItems: 'flex-start' } },
    { edge: 'end', room: { marginStart: -56, alignItems: 'flex-end' } },
  ] as const)('넓은 꼬리표는 108까지 넘치고 $edge 쪽에 맞춥니다', async ({ edge, room }) => {
    await column({ isCurrent: true, tagEdge: edge });
    expect(flatStyle(screen.getByTestId('tag-room', HIDDEN))).toMatchObject({
      width: 108,
      ...room,
    });
  });

  test('라벨 줄은 받은 높이를 지키고, 받지 않은 줄은 없습니다', async () => {
    await column({ rowHeights: { tenGod: 32, branchTenGod: 16 } });
    expect(flatStyle(screen.getByTestId('label-row-tenGod'))).toMatchObject({
      minHeight: 32,
      justifyContent: 'flex-end',
    });
    // 이 기둥에 라벨이 없어도 자리는 남습니다.
    expect(flatStyle(screen.getByTestId('label-row-branchTenGod')).minHeight).toBe(16);
    expect(screen.queryByTestId('label-row-twelveStage')).toBeNull();
    expect(onLabelHeight).toHaveBeenCalledWith('tenGod', 16);
  });

  test('누르는 자리는 위아래로 붙은 라벨의 글자를 덮지 않습니다', async () => {
    const chip = { text: '정관', onPress: noop };
    const rowHeights = { tenGod: 32, branchTenGod: 32, twelveStage: 16 };
    const slops = () =>
      screen.getAllByRole('button').map(({ props }) => props.hitSlop as Record<string, number>);
    await column({
      labels: { tenGod: chip, branchTenGod: chip, twelveStage: { ...chip, text: '장생' } },
      rowHeights,
    });
    expect(slops()).toEqual([
      { top: 14, bottom: 14 },
      { top: 14, bottom: 0 },
      { top: 2, bottom: 14 },
    ]);
    await screen.unmount();
    await column({ labels: { twelveStage: chip }, rowHeights });
    expect(slops()).toEqual([{ top: 14, bottom: 14 }]);
  });

  test('시작 연도는 있을 때만 보입니다', async () => {
    await column();
    expect(screen.queryByText('1993', HIDDEN)).toBeNull();
    await screen.unmount();
    await column({ startYear: '1993' });
    expect(screen.getByText('1993', HIDDEN)).toBeTruthy();
  });

  test('묶음 이름에 지금을 붙여 읽고, 누르는 칩만 따로 읽습니다', async () => {
    await column({ isCurrent: true });
    expect(screen.getByLabelText('10세, 갑오, 지금')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '비견 뜻 보기' })).toBeOnTheScreen();
    for (const text of ['甲', '午', '지금', '10']) expect(screen.queryByText(text)).toBeNull();
  });

  test('누를 수 없는 라벨은 묶음 이름이 읽으므로 숨깁니다', async () => {
    await column({ labels: { tenGod: { text: '比肩' } } });
    expect(screen.queryByText('比肩')).toBeNull();
    expect(screen.getAllByText('比肩', HIDDEN).length).toBeGreaterThan(0);
  });
});

test('줄의 끝은 첫 기둥과 마지막 기둥이고, 하나뿐이면 앞쪽입니다', () => {
  expect([0, 1, 2].map((index) => tagEdgeOf(index, 3))).toEqual(['start', 'none', 'end']);
  expect(tagEdgeOf(0, 1)).toBe('start');
});

describe('compact', () => {
  const compact = (onPress?: () => undefined) =>
    render(
      <DesignHarness>
        <LuckPillarCompact
          pillar={ganji}
          tag="지금"
          kind={{ text: '대운', onPress }}
          period="30~39세"
          tenGods={[{ text: '비견', onPress: noop }, { text: '食神' }]}
          spoken="지금, 30~39세, 갑오"
        />
      </DesignHarness>,
    );

  test('강조 바탕 없이 칸 둘과 꼬리표, 기간, 십성을 보입니다', async () => {
    await compact();
    expect(screen.queryByTestId('highlight-current')).toBeNull();
    expect(screen.getAllByTestId('ohaeng-cell', HIDDEN)).toHaveLength(2);
    for (const text of ['지금', '대운', '30~39세', '食神'])
      expect(screen.getByText(text, HIDDEN)).toBeTruthy();
    expect(screen.getByRole('button', { name: '비견 뜻 보기' })).toBeOnTheScreen();
  });

  test('종류 칩은 누를 수 있을 때만 버튼입니다', async () => {
    const onPress = jest.fn();
    await compact(onPress);
    await fireEvent.press(screen.getByRole('button', { name: '대운 뜻 보기' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await screen.unmount();
    await compact();
    expect(screen.queryByRole('button', { name: '대운 뜻 보기' })).toBeNull();
  });

  test('칩 말고는 묶음 이름 하나로 읽습니다', async () => {
    await compact();
    expect(screen.getByLabelText('지금, 30~39세, 갑오')).toBeOnTheScreen();
    for (const text of ['甲', '午', '지금', '30~39세', '食神'])
      expect(screen.queryByText(text)).toBeNull();
  });
});

test('불러오는 중: 칸 둘과 십성 칩', async () => {
  await render(
    <DesignHarness>
      <LuckPillarSkeleton />
    </DesignHarness>,
  );
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN);
  expect(bones.map((bone) => flatStyle(bone).width)).toEqual([40, 40, 36]);
});
