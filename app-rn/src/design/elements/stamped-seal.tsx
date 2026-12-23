import { type ReactNode, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { sealEraseFrame, sealStampFrame } from '../interaction/frames';
import { linearTiming } from '../interaction/linear-timing';
import { useMotionPrefs } from '../interaction/motion-prefs';
import { PatternView } from '../interaction/pattern-view';
import { motionModeOf, patterns } from '../interaction/patterns';

import { hiddenFromReader } from './hidden-from-reader';
import { Seal, type sealSizes, type SealVariant } from './seal';

interface StampedSealProps {
  isStamped: boolean;
  size?: keyof typeof sealSizes;
  variant?: SealVariant;
  /** 도장을 놓을 자리. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** 도장에 얹을 아이콘. */
  children?: ReactNode;
}

/** 켜면 찍히고(`seal.stamp`) 끄면 번지며 지워지는(`seal.erase`) 도장. 처음 모습은 움직이지 않습니다. */
export function StampedSeal(props: StampedSealProps) {
  const changes = useChangeCount(props.isStamped);
  // 바뀔 때마다 새로 그려 처음부터 움직입니다.
  return <Mark key={changes} {...props} moves={changes > 0} />;
}

/** `value`가 바뀐 횟수. */
function useChangeCount(value: boolean): number {
  const [last, setLast] = useState({ value, changes: 0 });
  if (last.value === value) return last.changes;
  setLast({ value, changes: last.changes + 1 });
  return last.changes + 1;
}

/** 다 지워지면 그리지 않습니다. */
function Mark({
  isStamped,
  size = 'row',
  variant = 'fill',
  moves,
  style,
  testID,
  children,
}: StampedSealProps & { moves: boolean }) {
  const pattern = isStamped ? patterns.sealStamp : patterns.sealErase;
  const mode = motionModeOf(pattern, useMotionPrefs());
  const [isErased, setIsErased] = useState(!isStamped && !moves);
  const progress = useSharedValue(moves ? 0 : 1);

  useEffect(() => {
    if (!moves) return;
    progress.value = withTiming(1, linearTiming(pattern.duration), (finished) => {
      if (finished && !isStamped) scheduleOnRN(setIsErased, true);
    });
  }, [moves, isStamped, pattern.duration, progress]);

  const frame = useDerivedValue(() =>
    isStamped ? sealStampFrame(progress.value, mode) : sealEraseFrame(progress.value, mode),
  );
  if (isErased) return null;
  return (
    <View {...hiddenFromReader} pointerEvents="none" style={style}>
      <PatternView testID={testID} frame={frame} blurs={moves && mode === 'full'}>
        <Seal size={size} variant={variant}>
          {children}
        </Seal>
      </PatternView>
    </View>
  );
}
