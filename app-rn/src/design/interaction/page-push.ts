import type { StackCardStyleInterpolator, StackNavigationOptions } from 'expo-router/js-stack';

import { motion } from '../tokens/gen/tokens';

import { pagePushFrame } from './frames';
import { type MotionMode, patterns } from './patterns';

/** 곡선을 몇 토막의 직선으로 그릴지. 네이티브 움직임은 곡선을 입힌 값을 받지 않습니다. */
const STEPS = 32;
const progressStops = Array.from({ length: STEPS + 1 }, (_, step) => step / STEPS);

/** iOS에서 뒤로 가는 밀기가 시작되는 왼쪽 가장자리의 폭. */
const BACK_SWIPE_EDGE = 20;

/**
 * 화면 쌓기 이동(`page.push`, V67, A110). 새 화면만 움직이고 뒤 화면은 그대로입니다. 진행은 시간에 고르게 가고
 * 곡선은 값에 입혀, 뒤로 가기와 가장자리 밀기에서 같은 움직임이 거꾸로 돌아갑니다.
 */
export function pagePushOptions(mode: MotionMode): StackNavigationOptions {
  const timing = {
    animation: 'timing',
    config: { duration: patterns.pagePush.duration, easing: (time: number) => time },
  } as const;
  return {
    transitionSpec: { open: timing, close: timing },
    cardStyleInterpolator: pagePushInterpolator(mode),
    cardOverlayEnabled: false,
    cardShadowEnabled: false,
    gestureResponseDistance: BACK_SWIPE_EDGE,
  };
}

const pagePushInterpolator = (mode: MotionMode): StackCardStyleInterpolator => {
  const frames = progressStops.map((progress) => pagePushFrame(progress, mode));
  return ({ current }) => ({
    cardStyle: {
      opacity: current.progress.interpolate({
        inputRange: progressStops,
        outputRange: frames.map(({ opacity }) => opacity),
      }),
      transform: [
        {
          translateX: current.progress.interpolate({
            inputRange: progressStops,
            outputRange: frames.map(({ remaining }) => remaining * motion.pageOffset),
          }),
        },
      ],
    },
  });
};
