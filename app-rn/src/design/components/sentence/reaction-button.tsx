import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { icons } from '../../elements/icons';
import { Seal } from '../../elements/seal';
import { sealEraseFrame, sealStampFrame, standard } from '../../interaction/frames';
import { haptics } from '../../interaction/haptics';
import { MIN_TARGET } from '../../interaction/hit-slop';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { motionModeOf, patternDuration, patterns, patternValues } from '../../interaction/patterns';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';

const { heart: Heart } = icons;
const HEART_SIZE = 22;

/**
 * 문장 반응(좋아요, `reaction-button`). 켜면 낙관이 찍히고 끄면 번지며 지워집니다. 총운 문장 아래 오른쪽 끝에
 * 홀로 둡니다(D57). 켜짐은 부르는 쪽이 갖고, 누르면 응답을 기다리지 않고 바꿉니다.
 */
export function ReactionButton({
  isOn,
  onChange,
  label,
}: {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** 스크린리더 이름. 켜짐은 상태로 따로 읽습니다. */
  label: string;
}) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const changes = useChangeCount(isOn);
  return (
    <Pressable
      testID="today.reaction.label"
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: isOn }}
      onFocus={() => {
        setIsFocused(true);
      }}
      onBlur={() => {
        setIsFocused(false);
      }}
      onPress={() => {
        // 끌 때는 울리지 않습니다.
        if (!isOn) haptics.light();
        onChange(!isOn);
      }}
      style={styles.target}
    >
      {!isOn && (
        <View {...hiddenFromReader} testID="reaction-heart" style={styles.heart}>
          <Heart size="100%" weight="light" color={colors.textSecondary} />
        </View>
      )}
      {/* 바뀔 때마다 새로 그려 처음부터 움직입니다. 처음 모습은 움직이지 않습니다. */}
      <SealMark key={changes} isOn={isOn} moves={changes > 0} />
      <FocusRing isFocused={isFocused} />
    </Pressable>
  );
}

/** `value`가 바뀐 횟수. */
function useChangeCount(value: boolean): number {
  const [last, setLast] = useState({ value, changes: 0 });
  if (last.value === value) return last.changes;
  setLast({ value, changes: last.changes + 1 });
  return last.changes + 1;
}

/** 찍히거나 지워지는 도장. 다 지워지면 그리지 않습니다. */
function SealMark({ isOn, moves }: { isOn: boolean; moves: boolean }) {
  const { colors } = useTheme();
  const pattern = isOn ? patterns.sealStamp : patterns.sealErase;
  const mode = motionModeOf(pattern, useMotionPrefs());
  const [isErased, setIsErased] = useState(!isOn && !moves);
  const progress = useSharedValue(moves ? 0 : 1);

  useEffect(() => {
    if (!moves) return;
    progress.value = withTiming(1, linearTiming(pattern.duration), (finished) => {
      if (finished && !isOn) scheduleOnRN(setIsErased, true);
    });
  }, [moves, isOn, pattern.duration, progress]);

  const frame = useDerivedValue(() =>
    isOn ? sealStampFrame(progress.value, mode) : sealEraseFrame(progress.value, mode),
  );
  if (isErased) return null;
  return (
    <View {...hiddenFromReader} pointerEvents="none" style={styles.layer}>
      <PatternView testID="reaction-seal" frame={frame} blurs={moves && mode === 'full'}>
        <Seal size="row">
          <View style={styles.heart}>
            <Heart size="100%" weight="regular" color={colors.actionOnPrimary} />
          </View>
        </Seal>
      </PatternView>
    </View>
  );
}

/** 키보드나 스위치 초점의 테두리(`focus.ring`). */
function FocusRing({ isFocused }: { isFocused: boolean }) {
  const { colors } = useTheme();
  const duration = patternDuration(patterns.focusRing, useMotionPrefs());
  const [isVisible, setIsVisible] = useState(false);
  if (isFocused && !isVisible) setIsVisible(true);
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withTiming(isFocused ? 1 : 0, linearTiming(duration), (finished) => {
      if (finished && !isFocused) scheduleOnRN(setIsVisible, false);
    });
  }, [isFocused, duration, shown]);

  const [thin, thick] = patternValues.focus.width;
  const ring = useAnimatedStyle(() => {
    const v = standard(shown.value);
    return {
      borderWidth: thin + (thick - thin) * v,
      borderColor: interpolateColor(v, [0, 1], [colors.line, colors.actionPrimary]),
    };
  });
  if (!isVisible) return null;
  return (
    <Animated.View
      testID="reaction-focus-ring"
      pointerEvents="none"
      style={[styles.layer, styles.ring, ring]}
    />
  );
}

const styles = StyleSheet.create({
  target: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    width: MIN_TARGET,
    height: MIN_TARGET,
    marginTop: space.s8,
  },
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  heart: { width: HEART_SIZE, height: HEART_SIZE },
  ring: { borderRadius: MIN_TARGET / 2 },
});
