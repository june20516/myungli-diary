import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { messagesByLanguage } from '@/core/l10n/messages';
import {
  FortuneVerdict,
  type FortuneVerdictProps,
  FortuneVerdictSkeleton,
  levelName,
  markerPosition,
  orderedItems,
} from '@/design/components/calendar/fortune-verdict';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const NAMES: Record<string, string> = {
  yongsin_day: '용신의 날',
  hap: '합',
  gisin_day: '기신의 날',
};
const TWO_ITEMS = [
  { id: 'gisin_day', score: -2 },
  { id: 'hap', score: 1 },
];

const verdict = (props: Partial<FortuneVerdictProps> = {}) => (
  <DesignHarness>
    <FortuneVerdict
      score={0}
      nameOf={(id) => NAMES[id]}
      meaningOf={(id) => `${NAMES[id] ?? ''} 뜻`}
      {...props}
    />
  </DesignHarness>
);
const show = (props?: Partial<FortuneVerdictProps>) => render(verdict(props));

const rowLabels = () =>
  screen.queryAllByTestId('score-row').map(({ props }) => String(props.accessibilityLabel));
const toggle = async () => {
  await fireEvent.press(screen.getByTestId('verdict-card'));
  await advanceTime(1000);
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test.each([
  [-5, 0],
  [-3, 0],
  [0, 0.5],
  [3, 1],
  [7, 1],
])('점수 %i의 표시 자리는 %d입니다', async (score, position) => {
  expect(markerPosition(score)).toBe(position);
  await show({ score });
  expect(flatStyle(screen.getByTestId('verdict-marker', HIDDEN)).start).toBe(
    `${String(position * 100)}%`,
  );
});

test('더함 먼저, 뺌 다음이고 같은 부호는 받은 순서이며 0점은 뺍니다', () => {
  const items = [
    { id: 'a', score: -1 },
    { id: 'b', score: 2 },
    { id: 'zero', score: 0 },
    { id: 'c', score: -2 },
    { id: 'd', score: 1 },
  ];
  expect(orderedItems(items).map(({ id }) => id)).toEqual(['b', 'd', 'a', 'c']);
});

test('단계 이름은 달력 범례와 같은 낱말입니다', () => {
  const messages = messagesByLanguage.ko;
  expect([-2, -1, 1, 2].map((score) => levelName(messages, score))).toEqual([
    '조심할 날',
    '무난한 날',
    '무난한 날',
    '잘 풀리는 날',
  ]);
});

test.each([[undefined], [[]]])(
  '내역이 %p이면 막대와 이름만 있고 누를 수 없습니다',
  async (items) => {
    await show({ items });
    expect(screen.getByLabelText('길흉판정, 무난한 날')).toBeOnTheScreen();
    expect(screen.getByText('조심할 날')).toBeOnTheScreen();
    expect(screen.getByText('잘 풀리는 날')).toBeOnTheScreen();
    expect(screen.queryByTestId('verdict-card')).toBeNull();
    expect(screen.queryByText('내역 보기')).toBeNull();
  },
);

test('처음에는 접혀 있고, 카드를 누를 때마다 펼치고 접습니다(V108)', async () => {
  await show({ items: TWO_ITEMS });
  expect(rowLabels()).toEqual([]);
  expect(screen.getByRole('button', { name: '내역 보기', expanded: false })).toBeOnTheScreen();
  expect(screen.getByTestId('icon-caretDown-regular', HIDDEN)).toBeOnTheScreen();
  await toggle();
  expect(rowLabels()).toEqual([
    '합, 합 뜻, 좋은 쪽으로 1',
    '기신의 날, 기신의 날 뜻, 조심할 쪽으로 2',
  ]);
  expect(screen.getByLabelText('길흉판정, 무난한 날')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: '접기', expanded: true })).toBeOnTheScreen();
  expect(screen.getByTestId('icon-caretUp-regular', HIDDEN)).toBeOnTheScreen();
  await toggle();
  expect(rowLabels()).toEqual([]);
});

test('내역은 스미고, 접을 때는 다 사라진 뒤에 자리가 줄어듭니다', async () => {
  await show({ items: TWO_ITEMS });
  const opacity = () => {
    let element = screen.getAllByTestId('score-row')[0]?.parent;
    while (element && animatedStyle(element).opacity === undefined) element = element.parent;
    return element && animatedStyle(element).opacity;
  };
  await fireEvent.press(screen.getByTestId('verdict-card'));
  await advanceTime(100);
  expect(opacity()).toBeLessThan(1);
  await advanceTime(1000);
  expect(opacity()).toBe(1);
  await fireEvent.press(screen.getByTestId('verdict-card'));
  await advanceTime(50);
  expect(rowLabels()).toHaveLength(2);
  await advanceTime(1000);
  expect(rowLabels()).toEqual([]);
});

test('스크린리더로는 안내 줄을 눌러 펼칩니다', async () => {
  await show({ items: TWO_ITEMS });
  await fireEvent(screen.getByTestId('day-sheet.verdict.expand'), 'accessibilityAction', {
    nativeEvent: { actionName: 'activate' },
  });
  await advanceTime(1000);
  expect(screen.getByTestId('day-sheet.verdict.collapse')).toBeOnTheScreen();
  expect(rowLabels()).toHaveLength(2);
});

test('펼친 내역의 태그를 누르면 뜻만 열고 카드는 접지 않습니다(V61)', async () => {
  const onItemPress = jest.fn();
  await show({ items: TWO_ITEMS, onItemPress });
  await toggle();
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  await user.press(screen.getByRole('button', { name: '합' }));
  await advanceTime(1000);
  expect(onItemPress).toHaveBeenCalledWith({ id: 'hap', score: 1 });
  expect(screen.getByTestId('day-sheet.verdict.collapse')).toBeOnTheScreen();
});

test('이름을 모르는 항목은 그리지 않고, 접힌 채로도 한 번 알립니다', async () => {
  const onUnrenderable = jest.fn();
  const items = [
    { id: 'hyeong', score: -1 },
    { id: 'hap', score: 1 },
  ];
  await show({ items, onUnrenderable });
  await screen.rerender(verdict({ items, onUnrenderable }));
  expect(onUnrenderable.mock.calls).toEqual([[['hyeong']]]);
  await toggle();
  expect(rowLabels()).toHaveLength(1);
});

test('막대와 표시의 모양', async () => {
  await show();
  expect(flatStyle(screen.getByTestId('verdict-track', HIDDEN)).height).toBe(4);
  expect(flatStyle(screen.getByTestId('verdict-marker', HIDDEN))).toMatchObject({
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: colors.actionPrimary,
    backgroundColor: colors.bgSheet,
  });
});

test('불러오는 중에는 막대 자리 뼈 하나와 세 이름만 둡니다(V108)', async () => {
  await render(
    <DesignHarness>
      <FortuneVerdictSkeleton />
    </DesignHarness>,
  );
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(1);
  expect(screen.getByText('무난한 날')).toBeOnTheScreen();
  expect(screen.queryByText('내역 보기')).toBeNull();
});
