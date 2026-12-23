import { stackedHitSlop, verticalHitSlop } from '@/design/interaction/hit-slop';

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
