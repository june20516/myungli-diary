import { clearHitSlop, stackedHitSlop, verticalHitSlop } from '@/design/interaction/hit-slop';

test('최소 크기보다 낮은 만큼만 위아래로 나눠 넓힙니다', () => {
  expect(verticalHitSlop(16)).toEqual({ top: 14, bottom: 14 });
  expect(verticalHitSlop(50)).toEqual({ top: 0, bottom: 0 });
});

test('쌓인 것은 바깥쪽만 끝까지 넓히고, 사이의 틈은 아래 것이 받습니다', () => {
  const slops = [0, 1, 2].map((index) => stackedHitSlop(16, { index, count: 3, gap: 4 }));
  expect(slops).toEqual([
    { top: 14, bottom: 0 },
    { top: 4, bottom: 0 },
    { top: 4, bottom: 14 },
  ]);
  expect(stackedHitSlop(16, { index: 0, count: 1, gap: 4 })).toEqual(verticalHitSlop(16));
});

describe('먼저 그린 이웃의 원래 자리는 덮지 않습니다', () => {
  const slop = { top: 14, bottom: 14, left: 28, right: 0 };
  const icon = { x: 100, y: 60, width: 20, height: 20 };

  test.each([
    ['이웃이 없으면 그대로', undefined, slop],
    ['위 이웃은 틈까지만', { x: 60, y: 30, width: 60, height: 26 }, { ...slop, top: 4 }],
    ['왼쪽 위에서 걸치는 이웃도', { x: 40, y: 30, width: 36, height: 26 }, { ...slop, top: 4 }],
    ['겹친 줄이면 위로 넓히지 않음', { x: 90, y: 38, width: 30, height: 26 }, { ...slop, top: 0 }],
    ['같은 줄 왼쪽 이웃은 틈까지만', { x: 50, y: 58, width: 44, height: 26 }, { ...slop, left: 6 }],
    ['닿지 않는 왼쪽 위 이웃은 상관없음', { x: 0, y: 30, width: 40, height: 26 }, slop],
    ['아래 이웃은 스스로 먼저 받음', { x: 90, y: 84, width: 40, height: 26 }, slop],
  ])('%s', (_, other, expected) => {
    expect(clearHitSlop(slop, icon, [other])).toEqual(expected);
  });

  test('재기 전에는 그대로입니다', () => {
    expect(clearHitSlop(slop, undefined, [icon])).toEqual(slop);
  });
});
