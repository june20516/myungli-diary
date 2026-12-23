import { enter, standard } from '@/design/interaction/frames';
import { motion } from '@/design/tokens/gen/tokens';

/**
 * 스플래시 열림 애니메이션의 값(V151). 자리는 `docs/identity/design/logo/splash/splash-open.json`에서 왔고, 단위는
 * 화면 전체 가운데에 놓인 288 캔버스입니다.
 */
export const splashOpen = {
  /** 네이티브 스플래시 표지와 같은 크기(V150). */
  canvas: 288,
  /** 층 그림 6장을 모두 겹쳐 그리는 자리. */
  layer: { left: -33.04, top: 55.85, width: 265.44, height: 176.96 },
  /** 오른쪽 속지. 넘어가는 면의 그늘이 스칩니다. */
  pages: { left: 99.59, top: 81.43, width: 93.4, height: 123.21 },
  /** 표지와 속지가 넘어가는 세로 축. */
  hingeX: 99.07,
  /** 펼친 책을 가운데로 옮기는 거리. */
  slideX: 41.56,
  perspective: 368.76,
  growScale: 1.5,
  /** 넘어가는 면이 가장 어두울 때 줄이는 밝기. */
  flipDarken: 0.12,
  shade: { color: '40, 32, 24', alpha: 0.22, extent: 0.7 },
  /** 펼친 왼쪽 면 그림자가 나타나기 시작하는 표지 각도. */
  leftShadowFrom: 150,
  /** 다 펼쳐진 때. */
  duration: 1220,
} as const;

/** 넘어가는 면 셋과 넘김이 시작하는 때(ms). */
const flips = {
  cover: { start: motion.long, duration: motion.open },
  firstLeaf: { start: motion.long + 260, duration: motion.long },
  secondLeaf: { start: motion.long + 380, duration: motion.long },
} as const;

export type SplashFlip = keyof typeof flips;

/** 한 순간의 책. */
export interface SplashBookFrame {
  readonly scale: number;
  readonly slideX: number;
  readonly shadeOpacity: number;
  readonly leftShadowOpacity: number;
  /** 0°(오른쪽)에서 180°(왼쪽으로 넘어감). */
  readonly angles: Readonly<Record<SplashFlip, number>>;
}

/** 들린 정도(0~1). */
function liftOf(angle: number): number {
  'worklet';
  return Math.sin((angle * Math.PI) / 180);
}

/** 움직이기 시작한 뒤 `elapsed`ms의 책. */
export function splashBookAt(elapsed: number): SplashBookFrame {
  'worklet';
  const progress = (start: number, duration: number) =>
    Math.min(1, Math.max(0, (elapsed - start) / duration));
  const angleOf = ({ start, duration }: { start: number; duration: number }) =>
    180 * standard(progress(start, duration));

  const angles = {
    cover: angleOf(flips.cover),
    firstLeaf: angleOf(flips.firstLeaf),
    secondLeaf: angleOf(flips.secondLeaf),
  };
  const { growScale, slideX, shade, leftShadowFrom } = splashOpen;
  return {
    scale: 1 + (growScale - 1) * enter(progress(0, motion.long)),
    slideX: (slideX * angles.cover) / 180,
    shadeOpacity:
      shade.alpha *
      Math.max(liftOf(angles.cover), liftOf(angles.firstLeaf), liftOf(angles.secondLeaf)),
    leftShadowOpacity: Math.max(0, (angles.cover - leftShadowFrom) / (180 - leftShadowFrom)),
    angles,
  };
}

/** 넘어가는 면의 한쪽. 90°까지는 앞면이, 넘으면 뒷면이 보입니다. */
export type SplashSide = 'front' | 'back';

/**
 * 면의 한쪽을 그리는 값. 앞면은 오른쪽 끝이 앞으로 들리며 넘어가고, 뒷면은 넘어간 자리에서 바로 보이는 그림이라
 * 180°일 때 돌리지 않습니다.
 */
export function splashSideAt(
  angle: number,
  side: SplashSide,
): { isVisible: boolean; rotateY: number; darken: number } {
  'worklet';
  const isBackShown = angle > 90;
  return {
    isVisible: isBackShown === (side === 'back'),
    rotateY: side === 'back' ? 180 - angle : -angle,
    darken: splashOpen.flipDarken * liftOf(angle),
  };
}
