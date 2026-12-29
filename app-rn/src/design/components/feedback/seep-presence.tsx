import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  type SharedValue,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { appearFrame, disappearFrame, type Frame } from '../../interaction/frames';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { motionModeOf, patterns } from '../../interaction/patterns';

export interface SeepOptions {
  /** 보여야 하는지. */
  present: boolean;
  /** 처음부터 보일 때도 스며 나타날지. false면 다 나타난 상태로 시작합니다. */
  animateInitial?: boolean | undefined;
  /** 움직이지 않고 바로 바꿀지. */
  isInstant?: boolean;
  /** 사라짐이 끝났을 때. */
  onGone?: (() => void) | undefined;
}

export interface Seep {
  /** 그려야 하는지. 사라지는 동안에도 true입니다. */
  readonly isMounted: boolean;
  readonly frame: SharedValue<Frame>;
  /** 나타난 정도(0~1). 고르게 움직입니다. */
  readonly shown: SharedValue<number>;
}

/** `present`를 따라 `appear.seep`으로 나타나고 `disappear.seep`으로 사라지는 움직임. */
export function useSeep({
  present,
  animateInitial = true,
  isInstant = false,
  onGone,
}: SeepOptions): Seep {
  const mode = motionModeOf(patterns.appearSeep, useMotionPrefs());
  const [phase, setPhase] = useState<'hidden' | 'showing' | 'hiding'>(
    present ? 'showing' : 'hidden',
  );
  if (present && phase !== 'showing') setPhase('showing');
  if (!present && phase === 'showing') setPhase('hiding');

  const [startsShown] = useState(present && !animateInitial);
  const isStill = useRef(startsShown);
  const shown = useSharedValue(startsShown ? 1 : 0);
  const isHiding = useSharedValue(false);

  const timing = (duration: number) => linearTiming(isInstant ? 0 : duration);
  const finish = () => {
    setPhase((current) => (current === 'hiding' ? 'hidden' : current));
    onGone?.();
  };

  useEffect(() => {
    if (phase === 'hidden') return;
    if (isStill.current) {
      isStill.current = false;
      return;
    }
    if (phase === 'showing') {
      isHiding.value = false;
      shown.value = 0;
      shown.value = withTiming(1, timing(patterns.appearSeep.duration));
      return;
    }
    isHiding.value = true;
    shown.value = withTiming(0, timing(patterns.disappearSeep.duration), (finished) => {
      if (finished) scheduleOnRN(finish);
    });
    // `finish`와 `timing`은 그릴 때마다 새로 오지만, 상태가 바뀐 때의 것을 씁니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, shown, isHiding]);

  const frame = useDerivedValue(() =>
    isHiding.value ? disappearFrame(1 - shown.value, mode) : appearFrame(shown.value, mode),
  );
  return { isMounted: phase !== 'hidden', frame, shown };
}

/**
 * `present`를 따라 스며 나타나고 사라집니다. 사라지면 자리를 비웁니다.
 *
 * 토스트와 안내 배너처럼 상태가 풀리면 저절로 사라지는 표시가 씁니다.
 */
export function SeepPresence({
  style,
  testID,
  children,
  ...options
}: SeepOptions & { style?: StyleProp<ViewStyle>; testID?: string; children: ReactNode }) {
  const { isMounted, frame } = useSeep(options);
  if (!isMounted) return null;
  return (
    <PatternView frame={frame} blurs style={style} testID={testID}>
      {children}
    </PatternView>
  );
}

/**
 * `changeKey`가 바뀔 때만 자식을 다시 스미게 합니다. 처음에는 움직이지 않고, 자식의 상태는 그대로입니다.
 *
 * 받아 둔 내용을 먼저 보이고 server 응답으로 바꾸는 화면이 씁니다. 내용이 같으면 `changeKey`도 같아 그대로 있습니다.
 */
export function SeepOnChange({
  changeKey,
  style,
  testID,
  children,
}: {
  changeKey: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}) {
  const mode = motionModeOf(patterns.appearSeep, useMotionPrefs());
  const progress = useSharedValue(1);
  const lastKey = useRef(changeKey);
  useLayoutEffect(() => {
    if (lastKey.current === changeKey) return;
    lastKey.current = changeKey;
    progress.value = 0;
    progress.value = withTiming(1, linearTiming(patterns.appearSeep.duration));
  }, [changeKey, progress]);
  const frame = useDerivedValue(() => appearFrame(progress.value, mode));
  return (
    <PatternView frame={frame} blurs style={style} testID={testID}>
      {children}
    </PatternView>
  );
}
