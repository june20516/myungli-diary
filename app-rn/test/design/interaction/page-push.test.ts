import { Animated } from 'react-native';

import { pagePushFrame } from '@/design/interaction/frames';
import { pagePushOptions } from '@/design/interaction/page-push';
import type { MotionMode } from '@/design/interaction/patterns';
import { motion } from '@/design/tokens/gen/tokens';

interface CardStyle {
  opacity: number;
  transform: [{ translateX: number }];
}

function cardAt(progress: number, mode: MotionMode): CardStyle {
  const interpolate = pagePushOptions(mode).cardStyleInterpolator as unknown as (props: {
    current: { progress: Animated.Value };
  }) => { cardStyle: object };
  const { cardStyle } = interpolate({ current: { progress: new Animated.Value(progress) } });
  // 움직이는 값은 JSON으로 바꿀 때 지금 값이 됩니다.
  return JSON.parse(JSON.stringify(cardStyle)) as CardStyle;
}

test.each([0, 0.1, 0.33, 0.5, 0.77, 1])(
  '진행 %s에서 오른쪽 24부터 밀려 들어오며 나타납니다',
  (progress) => {
    const { remaining, opacity } = pagePushFrame(progress, 'full');
    const card = cardAt(progress, 'full');
    expect(card.opacity).toBeCloseTo(opacity, 2);
    expect(Math.abs(card.transform[0].translateX - motion.pageOffset * remaining)).toBeLessThan(
      0.1,
    );
  },
);

test('동작 줄이기면 옮기지 않고 투명도만 바뀝니다', () => {
  const card = cardAt(0.3, 'opacity-only');
  expect(card.transform[0].translateX).toBe(0);
  expect(card.opacity).toBeGreaterThan(0);
});

test('들어올 때와 나갈 때 같은 시간 동안 고르게 진행합니다', () => {
  const { transitionSpec } = pagePushOptions('full');
  expect(transitionSpec?.open).toEqual(transitionSpec?.close);
  expect(transitionSpec?.open.config).toMatchObject({ duration: motion.pageDuration });
});
