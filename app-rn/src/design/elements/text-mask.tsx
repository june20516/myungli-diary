import MaskedView from '@react-native-masked-view/masked-view';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { type AccessibilityRole, StyleSheet, View, type ViewProps } from 'react-native';

import { hiddenFromReader } from './hidden-from-reader';

/**
 * `maskElement`가 불투명한 만큼만 자식을 보입니다.
 *
 * 라이브러리의 타입 선언이 RN 0.88 타입과 맞지 않아 쓰는 속성만 다시 적습니다.
 */
export const Mask = MaskedView as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement; children: ReactNode }
>;

/** `shape`가 그려진 자리에만 `paint`를 칠합니다. 놓인 자리를 덮고, 읽히거나 눌리지 않습니다. */
export const PaintedShape = ({ shape, paint }: { shape: ReactNode; paint: ReactNode }) => (
  <Mask
    {...hiddenFromReader}
    pointerEvents="none"
    style={StyleSheet.absoluteFill}
    maskElement={<View>{shape}</View>}
  >
    {paint}
  </Mask>
);

/**
 * `text`의 글자 모양 안에만 `paint`를 칠합니다. 배치와 크기는 글자 그대로입니다. 자리를 잡는 글자는 투명해서
 * TalkBack이 건너뛰므로, 읽는 이름은 바깥 상자가 갖습니다.
 */
export function TextMask({
  text,
  paint,
  ...accessibility
}: {
  text: ReactNode;
  paint: ReactNode;
  accessibilityLabel: string;
  accessibilityRole?: AccessibilityRole | undefined;
}) {
  return (
    <View accessible {...accessibility}>
      <View style={styles.invisible}>{text}</View>
      <PaintedShape shape={text} paint={paint} />
    </View>
  );
}

const styles = StyleSheet.create({ invisible: { opacity: 0 } });
