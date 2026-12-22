import { patternValues } from './patterns';

export interface GlintSize {
  readonly width: number;
  readonly height: number;
}

/** 띠 양 끝에서 투명에서 띠 색으로 이어지는 몫. */
export const GLINT_EDGE = 0.2;

const { bandAngle, bandWidth } = patternValues.glint;
/** 띠가 나아가는 방향. CSS 각도는 위쪽이 0도이고 시계 방향입니다. */
const radians = (bandAngle * Math.PI) / 180;
export const glintDirection = { x: Math.sin(radians), y: -Math.cos(radians) } as const;

/** 세로로 선 띠를 이만큼 돌리면 나아가는 방향에 직각입니다. */
export const GLINT_TILT = bandAngle - 90;

/** 상자를 덮는 띠의 너비와 길이. 여러 줄 문단도 한 띠가 지나갑니다. */
export const glintBandSize = ({ width, height }: GlintSize): GlintSize => ({
  width: width * bandWidth,
  height: width * Math.abs(glintDirection.y) + height * glintDirection.x,
});

/**
 * 진행(0~1, 곡선을 입힌 값)에서 띠 가운데가 상자 가운데에서 떨어진 자리. 0이면 띠 끝이 상자 앞 모서리에, 1이면
 * 띠 시작이 상자 뒤 모서리에 닿습니다.
 */
export function glintOffset(
  { width, height }: GlintSize,
  progress: number,
): { x: number; y: number } {
  'worklet';
  const { x, y } = glintDirection;
  const travel = width * x + height * Math.abs(y) + width * bandWidth;
  const distance = (progress - 0.5) * travel;
  return { x: distance * x, y: distance * y };
}
