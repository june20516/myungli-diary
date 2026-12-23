import { type ReactNode, useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useStore } from 'zustand';

import { BackdropBlur, BackdropSource } from '../../../modules/target-blur';

import { SplashBook } from './splash-book';
import type { SplashGate } from './splash-gate';
import { splashBookAt, splashOpen } from './splash-open';

import { hideNativeSplash } from '@/core/platform/native-splash';
import { hiddenFromReader } from '@/design/elements/hidden-from-reader';
import { appearFrame, disappearFrame } from '@/design/interaction/frames';
import { linearTiming } from '@/design/interaction/linear-timing';
import { useMotionPrefs } from '@/design/interaction/motion-prefs';
import { PatternView } from '@/design/interaction/pattern-view';
import { type MotionMode, motionModeOf, patterns } from '@/design/interaction/patterns';
import { useTheme } from '@/design/theme/theme';

/** 층 그림을 기다리는 한계. */
const IMAGE_WAIT_MS = 1000;

/**
 * 덮개의 단계.
 * - `loading`: 층 그림을 읽는 동안. 네이티브 스플래시가 보입니다.
 * - `opening`, `opened`: 책이 펼쳐지고, 다 펼친 채 진입 계산을 기다립니다.
 * - `clearing`, `cleared`: 광고 동의 창이 뜨기 전에 책을 거두고 바탕만 남깁니다.
 * - `leaving`, `gone`: 다음 화면이 스며들고 덮개가 사라집니다.
 */
type Phase = 'loading' | 'opening' | 'opened' | 'clearing' | 'cleared' | 'leaving' | 'gone';

/**
 * 앱 위에 스플래시 열림 애니메이션을 한 번 얹습니다(D157 ⑦, V151). 네이티브 스플래시와 같은 자리의 닫힌 책에서
 * 시작하고, 책이 다 펼쳐지고 진입 계산도 끝나면 다음 화면이 스며듭니다. 동작 줄이기면 닫힌 책 그대로 있습니다.
 *
 * 덮개는 누름을 막지 않고 스크린리더가 읽지 않습니다.
 */
export function SplashHost({
  gate,
  isEntryReady,
  children,
}: {
  gate: SplashGate;
  /** 진입 계산이 끝났는지. 실패해도 끝난 것입니다. */
  isEntryReady: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const prefs = useMotionPrefs();
  const appearMode = motionModeOf(patterns.appearSeep, prefs);
  const disappearMode = motionModeOf(patterns.disappearSeep, prefs);
  const isClearRequested = useStore(gate.store, (state) => state.isClearRequested);
  const [phase, setPhase] = useState<Phase>('loading');

  if (phase === 'opened' && isClearRequested) setPhase('clearing');
  else if ((phase === 'opened' || phase === 'cleared') && isEntryReady) setPhase('leaving');

  const elapsed = useSharedValue(0);
  const cleared = useSharedValue(0);
  const left = useSharedValue(0);

  const start = () => {
    setPhase((current) => (current === 'loading' ? 'opening' : current));
  };

  useLayoutEffect(() => {
    gate.attach();
    return () => {
      gate.detach();
    };
  }, [gate]);

  useEffect(() => {
    const timer = setTimeout(start, IMAGE_WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const animate = (value: SharedValue<number>, to: number, duration: number, next: Phase) => {
      value.value = withTiming(to, linearTiming(duration), (finished) => {
        if (finished) scheduleOnRN(setPhase, next);
      });
    };
    switch (phase) {
      case 'opening':
        void hideNativeSplash().then(() => {
          if (prefs.reduceMotion) setPhase('opened');
          else animate(elapsed, splashOpen.duration, splashOpen.duration, 'opened');
        });
        return;
      case 'clearing':
        animate(cleared, 1, patterns.disappearSeep.duration, 'cleared');
        return;
      case 'cleared':
        gate.markCleared();
        return;
      case 'leaving':
        animate(left, 1, patterns.appearSeep.duration, 'gone');
        return;
      case 'gone':
        gate.detach();
        return;
      case 'loading':
      case 'opened':
        return;
    }
    // 도중에 동작 줄이기를 바꿔도 시작한 움직임은 그대로 끝냅니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, gate, elapsed, cleared, left]);

  const book = useDerivedValue(() => splashBookAt(elapsed.value));
  const clearing = useDerivedValue(() => disappearFrame(cleared.value, disappearMode));
  const cover = useAnimatedStyle(() => ({
    opacity: 1 - appearFrame(left.value, appearMode).opacity,
  }));

  return (
    <View style={styles.fill}>
      <BackdropSource style={styles.fill}>{children}</BackdropSource>
      {phase === 'leaving' && <SeepBlur progress={left} mode={appearMode} />}
      {phase !== 'gone' && (
        <Animated.View
          {...hiddenFromReader}
          testID="splash"
          pointerEvents="none"
          needsOffscreenAlphaCompositing
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.bgBase }, cover]}
        >
          {phase !== 'cleared' && (
            <PatternView frame={clearing} blurs isOneLayer style={StyleSheet.absoluteFill}>
              <View style={styles.center}>
                <SplashBook frame={book} onReady={start} />
              </View>
            </PatternView>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const AnimatedBackdropBlur = Animated.createAnimatedComponent(BackdropBlur);

/**
 * 스며드는 다음 화면의 흐림. 앱 전체를 흐림 뷰에 담아 두지 않으려고 덮개와 화면 사이에 잠깐만 놓습니다.
 */
function SeepBlur({ progress, mode }: { progress: SharedValue<number>; mode: MotionMode }) {
  const blurred = useAnimatedProps(() => ({ sigma: appearFrame(progress.value, mode).blur }));
  if (mode !== 'full') return null;
  return (
    <AnimatedBackdropBlur
      testID="splash-seep-blur"
      pointerEvents="none"
      animatedProps={blurred}
      sigma={0}
      style={StyleSheet.absoluteFill}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
