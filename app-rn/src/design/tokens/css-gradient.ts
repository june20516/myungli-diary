import type { GradientToken } from './token-types';

/**
 * 그라데이션 토큰을 `backgroundImage` 값으로 바꿉니다.
 * 계약이 자리마다 다른 각도를 정하면 `angle`로 줍니다(예: `gradient.unlocked`는 토큰 90도, 근거 아이콘 135도).
 */
export function cssGradient(
  { stops, angle: tokenAngle }: GradientToken,
  angle = tokenAngle,
): string {
  const colorStops = stops.map(({ color, position }) => `${color} ${String(position * 100)}%`);
  return `linear-gradient(${[`${String(angle)}deg`, ...colorStops].join(', ')})`;
}
