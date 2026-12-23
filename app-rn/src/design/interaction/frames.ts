/**
 * 패턴의 진행(0~1)을 그 순간의 모습으로 바꾸는 식입니다.
 *
 * 진행은 선형으로 움직이고 곡선은 여기서 입힙니다. 모두 worklet이라 애니메이션 스타일 안에서 바로 부릅니다.
 */
import { Easing } from 'react-native-reanimated';

import { type Curve, type MotionMode, patterns, patternValues } from './patterns';

/** 한 순간의 모습. 적지 않은 값은 바뀌지 않습니다. */
export interface Frame {
  readonly opacity: number;
  /** 대상 자신의 흐림(표준편차, dp). */
  readonly blur: number;
  readonly scaleX: number;
  readonly scaleY: number;
  /** 자기 크기에 대한 이동 비율. */
  readonly shiftX: number;
  readonly shiftY: number;
}

const STILL: Frame = { opacity: 1, blur: 0, scaleX: 1, scaleY: 1, shiftX: 0, shiftY: 0 };

const easingOf = ([x1, y1, x2, y2]: Curve) => Easing.bezierFn(x1, y1, x2, y2);

export const seep = easingOf(patterns.appearSeep.curve);
export const standard = easingOf(patterns.disappearSeep.curve);
const stampPress = easingOf(patternValues.stamp.press.curve);
export const enter = easingOf(patterns.sheetEnter.curve);
const exit = easingOf(patterns.sheetExit.curve);
const page = easingOf(patterns.pagePush.curve);

/** 모드가 허락하지 않는 효과를 뺍니다. */
function limit(frame: Frame, mode: MotionMode): Frame {
  'worklet';
  if (mode === 'full') return frame;
  if (mode === 'no-blur') return { ...frame, blur: 0 };
  return { ...STILL, opacity: frame.opacity };
}

export function appearFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = seep(progress);
  return limit({ ...STILL, opacity: v, blur: patternValues.appear.blur * (1 - v) }, mode);
}

export function disappearFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = standard(progress);
  return limit({ ...STILL, opacity: 1 - v, blur: patternValues.appear.blur * v }, mode);
}

/** 새 선택 표시. `from`은 이전 표시가 있던 쪽(-1 앞, 1 뒤)이고, 0이면 제자리에서 스밉니다. */
export function selectIncomingFrame(progress: number, mode: MotionMode, from: -1 | 0 | 1): Frame {
  'worklet';
  const { distance, blur, incomingScale } = patternValues.select;
  const v = seep(progress);
  const scale = incomingScale + (1 - incomingScale) * v;
  return limit(
    {
      ...STILL,
      opacity: v,
      blur: blur * (1 - v),
      scaleX: scale,
      scaleY: scale,
      shiftX: from * distance * (1 - v),
    },
    mode,
  );
}

/** 이전 선택 표시. 새 표시보다 먼저 사라집니다. */
export function selectOutgoingFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const { blur, outgoing } = patternValues.select;
  const v = standard(
    Math.min(1, (progress * patterns.selectSeepSlide.duration) / outgoing.duration),
  );
  const scale = 1 + (outgoing.scale - 1) * v;
  return limit({ ...STILL, opacity: 1 - v, blur: blur * v, scaleX: scale, scaleY: scale }, mode);
}

/**
 * 숨쉬기의 투명도. `cycle`은 밝아졌다 어두워지는 한 바퀴(0~1)이고, 돌아올 때는 곡선을 거꾸로 되짚습니다.
 * `index`번째 줄은 앞줄보다 150ms 늦습니다.
 */
export function breatheOpacity(cycle: number, index: number): number {
  'worklet';
  const { minOpacity, stagger } = patternValues.breathe;
  const lag = (index * stagger) / (patterns.loadingBreathe.duration * 2);
  const phase = (((cycle - lag) % 1) + 1) % 1;
  const v = standard(phase < 0.5 ? phase * 2 : 2 - phase * 2);
  return minOpacity + (1 - minOpacity) * v;
}

export function sealStampFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const { split, press } = patternValues.stamp;
  const [startBlur, splitBlur] = press.blur;
  if (progress < split) {
    const v = stampPress(progress / split);
    const scale = press.scale - (press.scale - 1) * v;
    return limit(
      {
        ...STILL,
        opacity: press.opacity * v,
        blur: startBlur - (startBlur - splitBlur) * v,
        scaleX: scale,
        scaleY: scale,
      },
      mode,
    );
  }
  const v = seep((progress - split) / (1 - split));
  return limit(
    { ...STILL, opacity: press.opacity + (1 - press.opacity) * v, blur: splitBlur * (1 - v) },
    mode,
  );
}

export function sealEraseFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = standard(progress);
  return limit({ ...STILL, opacity: 1 - v, blur: patternValues.erase.blur * v }, mode);
}

export function underlineGrowFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = seep(progress);
  return mode === 'opacity-only' ? { ...STILL, opacity: v } : { ...STILL, scaleX: v };
}

export function sheetEnterFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = enter(progress);
  return mode === 'opacity-only' ? { ...STILL, opacity: v } : { ...STILL, shiftY: 1 - v };
}

export function sheetExitFrame(progress: number, mode: MotionMode): Frame {
  'worklet';
  const v = exit(progress);
  return mode === 'opacity-only' ? { ...STILL, opacity: 1 - v } : { ...STILL, shiftY: v };
}

/** 시트 덮개의 투명도. 시트보다 짧은 280ms에 끝납니다. */
export function scrimOpacity(progress: number, direction: 'enter' | 'exit'): number {
  'worklet';
  const { duration } = direction === 'enter' ? patterns.sheetEnter : patterns.sheetExit;
  const v = standard(Math.min(1, (progress * duration) / patternValues.scrim.duration));
  return direction === 'enter' ? v : 1 - v;
}

/**
 * 위에 시트가 쌓인 아래 시트의 이동(dp)과 검은 덮개의 투명도(V110). `lift`는 다 쌓였을 때 올라갈 거리이고,
 * `drag`는 위 시트를 끌어 내린 비율(0~1)입니다. 동작 줄이기면 바로 올라간 자리에 두고 덮개만 바꿉니다.
 */
export function sheetStackFrame(
  progress: number,
  mode: MotionMode,
  { lift, drag }: { lift: number; drag: number },
): { translateY: number; veilOpacity: number } {
  'worklet';
  const v = enter(progress) * (1 - Math.min(1, Math.max(0, drag)));
  const translateY = mode === 'opacity-only' ? (progress > 0 ? -lift : 0) : -lift * v;
  return { translateY, veilOpacity: (1 - patternValues.stack.sheetBrightness) * v };
}

/** 겹쳐 바뀌는 탭 화면의 투명도 곡선(V104). */
export function tabSwitchProgress(progress: number): number {
  'worklet';
  return standard(progress);
}

/** 화면 이동에서 남은 이동 비율(1이면 24dp 오른쪽)과 투명도(V67). */
export function pagePushFrame(
  progress: number,
  mode: MotionMode,
): { remaining: number; opacity: number } {
  'worklet';
  const v = page(progress);
  return { remaining: mode === 'opacity-only' ? 0 : 1 - v, opacity: v };
}

/** 다 자란 얼룩의 반지름. 진한 부분이 누른 자리에서 가장 먼 모서리까지 닿습니다(V61). */
export function inkRadius(
  size: { width: number; height: number },
  origin: { x: number; y: number },
): number {
  'worklet';
  const dx = Math.max(origin.x, size.width - origin.x);
  const dy = Math.max(origin.y, size.height - origin.y);
  return Math.hypot(dx, dy) / patternValues.ink.solidUntil;
}

/**
 * 먹 번짐의 크기(다 자란 반지름의 배율)와 투명도. 다 자라기 전에 떼도 끝까지 이어 자라며 사라집니다.
 * 동작 줄이기면 크기 대신 전체 면의 투명도만 바뀝니다.
 */
export function inkFrame(
  { grow, release }: { grow: number; release: number },
  mode: MotionMode,
): { scale: number; opacity: number } {
  'worklet';
  const { alpha, release: released } = patternValues.ink;
  const grown = seep(grow);
  const v = seep(release);
  const opacity = alpha * (1 - v);
  if (mode === 'opacity-only') return { scale: 1, opacity: opacity * grown };
  return { scale: (grown + (1 - grown) * v) * (1 + (released.scale - 1) * v), opacity };
}
