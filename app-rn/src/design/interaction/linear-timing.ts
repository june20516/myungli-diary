import { Easing, ReduceMotion } from 'react-native-reanimated';

/**
 * 진행도(0~1)를 고르게 움직이는 설정. 곡선은 `frames.ts`가 입힙니다. 동작 줄이기도 앱의 대체 규칙이 맡으므로
 * reanimated가 움직임을 통째로 끄지 않게 합니다.
 */
export const linearTiming = (duration: number) => ({
  duration,
  easing: Easing.linear,
  reduceMotion: ReduceMotion.Never,
});
