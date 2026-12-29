import type { LayoutRectangle } from 'react-native';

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

/**
 * 먼저 그린 이웃들의 원래 자리를 덮지 않게 넓힐 거리를 줄입니다. 나중에 그린 것이 누름을 먼저 받으므로, 줄이지
 * 않으면 이웃을 눌러도 이것이 눌립니다. 자리는 모두 같은 상자를 기준으로 잰 값입니다.
 */
export function clearHitSlop<Slop extends HitSlop & { readonly left?: number }>(
  slop: Slop,
  frame: LayoutRectangle | undefined,
  earlier: readonly (LayoutRectangle | undefined)[],
): Slop {
  if (!frame) return slop;
  const { left = 0 } = slop;
  return earlier.reduce((cleared, other) => {
    if (!other) return cleared;
    const isAbove = other.y + other.height / 2 < frame.y;
    if (isAbove) {
      const gap = Math.max(0, frame.y - (other.y + other.height));
      const sharesColumn =
        other.x < frame.x + frame.width && frame.x - left < other.x + other.width;
      return sharesColumn ? { ...cleared, top: Math.min(cleared.top, gap) } : cleared;
    }
    const isBefore = other.x + other.width / 2 < frame.x && other.y < frame.y + frame.height;
    if (isBefore && cleared.left !== undefined) {
      const gap = Math.max(0, frame.x - (other.x + other.width));
      return { ...cleared, left: Math.min(cleared.left, gap) };
    }
    return cleared;
  }, slop);
}
