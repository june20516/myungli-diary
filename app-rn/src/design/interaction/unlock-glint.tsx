import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PaintedShape } from '../elements/text-mask';
import { useTheme } from '../theme/theme';
import { cssGradient } from '../tokens/css-gradient';
import type { GradientToken } from '../tokens/token-types';

import { standard } from './frames';
import { GLINT_EDGE, GLINT_TILT, glintBandSize, glintOffset, type GlintSize } from './glint-band';
import type { ViewHandle } from './ink-pressable';
import { linearTiming } from './linear-timing';
import { useMotionPrefs } from './motion-prefs';
import { patterns, patternValues } from './patterns';
import { useSurfaceActive } from './surface-active';

/** 아직 한 번도 지나가지 않은 대상이 화면 안에 들어왔는지 다시 보는 간격. */
const OFFSCREEN_RECHECK = 500;

interface GlintBeat {
  readonly isGlinting: boolean;
  readonly progress: SharedValue<number>;
  /** 대상을 등록하고, 지우는 함수를 돌려줍니다. */
  readonly register: (target: ViewHandle) => () => void;
}

const GlintBeatContext = createContext<GlintBeat | null>(null);
const GlintShapeContext = createContext(false);

/** 지금 그리는 것이 띠를 칠할 글자 모양인지. 모양에는 글자 뒤의 바탕을 넣지 않습니다. */
export const useIsGlintShape = (): boolean => use(GlintShapeContext);

/** 동작 줄이기라 반짝임 대신 `unlock.mark`를 그려야 하는지. */
export const useGlintReplaced = (): boolean => useMotionPrefs().reduceMotion;

/**
 * 열림 반짝임(`unlock.glint`, D118 ②)의 박자 하나. 안쪽 `UnlockGlint`가 모두 함께 반짝입니다.
 *
 * 들어온 뒤 `firstDelay`가 지나면 한 번, 그 뒤 10초마다 지나갑니다. 앱이 뒤로 가거나 화면이 덮이거나 대상이 모두
 * 화면 밖이면 쉽니다. 동작 줄이기면 돌지 않습니다.
 */
export function UnlockGlintScope({
  firstDelay = 0,
  once = false,
  isEnabled = true,
  children,
}: {
  /** 열린 내용이 나타나는 시간. */
  firstDelay?: number;
  /** 구매 직후처럼 한 번만 지나갑니다(V135). 쉬는 조건도 보지 않습니다. */
  once?: boolean;
  /** false면 대상이 아직 없는 것으로 보고 쉽니다. 켜지면 그때부터 `firstDelay`를 셉니다. */
  isEnabled?: boolean;
  children: ReactNode;
}) {
  const isReplaced = useGlintReplaced();
  const isAppActive = useAppActive();
  const isSurfaceActive = useSurfaceActive();
  const isRunning = isEnabled && !isReplaced && (once || (isAppActive && isSurfaceActive));

  const targets = useRef(new Set<ViewHandle>());
  const hasGlinted = useRef(false);
  const progress = useSharedValue(0);
  const [isGlinting, setIsGlinting] = useState(false);

  const register = useCallback((target: ViewHandle) => {
    targets.current.add(target);
    return () => {
      targets.current.delete(target);
    };
  }, []);

  const nextDelay = useEffectEvent((afterFirst: number) =>
    hasGlinted.current ? patternValues.glint.interval : afterFirst,
  );
  const firstDelayNow = useEffectEvent(() => nextDelay(firstDelay));

  useEffect(() => {
    if (!isRunning) return;
    let isStopped = false;
    let timer = schedule(firstDelayNow());

    function schedule(delay: number) {
      return setTimeout(() => void beat(), delay);
    }
    async function beat() {
      const isSeen = once || (await isAnyOnScreen(targets.current));
      // 재는 사이에 멈췄을 수 있습니다.

      if (isStopped) return;
      if (isSeen) {
        hasGlinted.current = true;
        setIsGlinting(true);
        progress.value = 0;
        progress.value = withTiming(1, linearTiming(patterns.unlockGlint.duration), (finished) => {
          if (finished) scheduleOnRN(setIsGlinting, false);
        });
      }
      if (!once) timer = schedule(nextDelay(OFFSCREEN_RECHECK));
    }

    return () => {
      isStopped = true;
      clearTimeout(timer);
      cancelAnimation(progress);
      setIsGlinting(false);
    };
  }, [isRunning, once, progress]);

  const beat = useMemo(
    () => ({ isGlinting, progress, register }),
    [isGlinting, progress, register],
  );
  return <GlintBeatContext value={isReplaced ? null : beat}>{children}</GlintBeatContext>;
}

/**
 * 반짝임 대상 글자. 박자에 맞춰 글자 모양 안으로 `gradient.unlocked` 띠가 지나갑니다. 지나가지 않는 동안에는
 * 아무것도 더 그리지 않습니다.
 */
export function UnlockGlint({ children }: { children: ReactNode }) {
  const beat = use(GlintBeatContext);
  const box = useRef<ViewHandle>(null);
  const [size, setSize] = useState<GlintSize>({ width: 0, height: 0 });
  const register = beat?.register;
  useEffect(() => (box.current ? register?.(box.current) : undefined), [register]);
  return (
    <View
      ref={box}
      collapsable={false}
      onLayout={({ nativeEvent: { layout } }) => {
        setSize({ width: layout.width, height: layout.height });
      }}
    >
      {children}
      {beat?.isGlinting && (
        <GlintShapeContext value>
          <PaintedShape shape={children} paint={<Band size={size} progress={beat.progress} />} />
        </GlintShapeContext>
      )}
    </View>
  );
}

function Band({ size, progress }: { size: GlintSize; progress: SharedValue<number> }) {
  const { gradients } = useTheme();
  const band = glintBandSize(size);
  const moved = useAnimatedStyle(() => {
    const { x, y } = glintOffset(size, standard(progress.value));
    return {
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${String(GLINT_TILT)}deg` }],
    };
  });
  return (
    <Animated.View
      testID="unlock-glint-band"
      style={[
        styles.band,
        {
          ...band,
          left: (size.width - band.width) / 2,
          top: (size.height - band.height) / 2,
          backgroundImage: cssGradient(fadedAtEdges(gradients.unlocked), 90),
        },
        moved,
      ]}
    />
  );
}

/** 띠 밖과 띠 가장자리는 글자의 원래 색이 보이도록 양 끝을 투명하게 잇습니다. */
export function fadedAtEdges({ stops, ...gradient }: GradientToken): GradientToken {
  const inner = stops.map(({ color, position }) => ({
    color,
    position: GLINT_EDGE + position * (1 - GLINT_EDGE * 2),
  }));
  const clear = (color = '') => `${color.slice(0, 7)}00`;
  return {
    ...gradient,
    stops: [
      { color: clear(stops[0]?.color), position: 0 },
      ...inner,
      { color: clear(stops.at(-1)?.color), position: 1 },
    ],
  };
}

function useAppActive(): boolean {
  const [state, setState] = useState(AppState.currentState);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', setState);
    return () => {
      subscription.remove();
    };
  }, []);
  return state === 'active';
}

async function isAnyOnScreen(targets: ReadonlySet<ViewHandle>): Promise<boolean> {
  const seen = await Promise.all([...targets].map(isOnScreen));
  return seen.includes(true);
}

const isOnScreen = (target: ViewHandle): Promise<boolean> =>
  new Promise((resolve) => {
    target.measureInWindow((left, top, width, height) => {
      const screen = Dimensions.get('window');
      const hasSize = width > 0 && height > 0;
      const isInside =
        left < screen.width && left + width > 0 && top < screen.height && top + height > 0;
      resolve(hasSize && isInside);
    });
  });

const styles = StyleSheet.create({ band: { position: 'absolute' } });
