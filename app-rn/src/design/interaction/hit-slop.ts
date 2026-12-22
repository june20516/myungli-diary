/** 누르는 자리의 최소 크기. */
export const MIN_TARGET = 44;

/** 자리가 `minTarget`보다 낮으면 위아래로 넓힐 거리. 모양과 배치는 그대로입니다. */
export function verticalHitSlop(
  height: number,
  minTarget = MIN_TARGET,
): { top: number; bottom: number } {
  const slop = Math.max(0, (minTarget - height) / 2);
  return { top: slop, bottom: slop };
}
