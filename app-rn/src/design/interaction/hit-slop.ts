/** 누르는 자리의 최소 크기. */
export const MIN_TARGET = 44;

/** 누르는 자리를 위아래로 넓힐 거리. */
export interface HitSlop {
  readonly top: number;
  readonly bottom: number;
}

/** 자리가 `minTarget`보다 낮으면 위아래로 넓힐 거리. 모양과 배치는 그대로입니다. */
export function verticalHitSlop(height: number, minTarget = MIN_TARGET): HitSlop {
  const slop = Math.max(0, (minTarget - height) / 2);
  return { top: slop, bottom: slop };
}

/**
 * 세로로 `gap`씩 띄워 쌓은 `count`개 가운데 `index`번째를 넓힐 거리. 이웃의 글자는 덮지 않고, 사이의 틈은 아래 것이
 * 받습니다.
 */
export function stackedHitSlop(
  height: number,
  { index, count, gap }: { index: number; count: number; gap: number },
): HitSlop {
  const { top, bottom } = verticalHitSlop(height);
  return {
    top: index === 0 ? top : Math.min(top, gap),
    bottom: index === count - 1 ? bottom : 0,
  };
}
