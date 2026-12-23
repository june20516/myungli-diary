import { type ReactNode, useLayoutEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { appearFrame, selectIncomingFrame, selectOutgoingFrame } from '../../interaction/frames';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { motionModeOf, patterns } from '../../interaction/patterns';

/** 새 표시가 오는 쪽(-1 앞, 1 뒤, 0 제자리). `first`는 아무것도 고르지 않은 상태에서 처음 고른 것입니다. */
export type SelectionOrigin = -1 | 0 | 1 | 'first';

type Phase = 'hidden' | 'still' | 'incoming' | 'outgoing';

/**
 * 고른 항목의 표시. 고르면 `select.seep-slide`로 들어오고 풀리면 사라집니다. 처음 고를 때는 옮겨 올 자리가 없어
 * `appear.seep`으로 나타나고, 처음부터 고른 항목은 움직이지 않습니다. 부모를 채웁니다.
 */
export function SelectionMark({
  isSelected,
  from,
  testID,
  children,
}: {
  isSelected: boolean;
  from: SelectionOrigin;
  testID: string;
  children: ReactNode;
}) {
  const [phase, setPhase] = useState<Phase>(isSelected ? 'still' : 'hidden');
  const isShowing = phase === 'still' || phase === 'incoming';
  if (isSelected && !isShowing) setPhase('incoming');
  if (!isSelected && isShowing) setPhase('outgoing');

  const isFirst = isSelected && from === 'first';
  const pattern = isFirst ? patterns.appearSeep : patterns.selectSeepSlide;
  const mode = motionModeOf(pattern, useMotionPrefs());
  /** 보이는 정도(0~1). 고르게 움직입니다. */
  const shown = useSharedValue(isSelected ? 1 : 0);

  useLayoutEffect(() => {
    if (phase === 'incoming') {
      shown.value = 0;
      shown.value = withTiming(1, linearTiming(pattern.duration));
    }
    if (phase === 'outgoing') {
      shown.value = 1;
      shown.value = withTiming(0, linearTiming(pattern.duration), (finished) => {
        if (finished) scheduleOnRN(setPhase, 'hidden');
      });
    }
    // 움직이는 도중에 `pattern`이 바뀌어도 처음 것으로 끝냅니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, shown]);

  const frame = useDerivedValue(() => {
    if (phase === 'outgoing') return selectOutgoingFrame(1 - shown.value, mode);
    if (from === 'first') return appearFrame(shown.value, mode);
    return selectIncomingFrame(shown.value, mode, from);
  });
  if (phase === 'hidden') return null;
  return (
    <PatternView testID={testID} frame={frame} blurs style={styles.fill}>
      {children}
    </PatternView>
  );
}

const styles = StyleSheet.create({ fill: { ...StyleSheet.absoluteFill, pointerEvents: 'none' } });
