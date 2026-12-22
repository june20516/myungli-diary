import MaskedView from '@react-native-masked-view/masked-view';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { hiddenFromReader } from './hidden-from-reader';

// 라이브러리의 타입 선언이 RN 0.88 타입과 맞지 않아 쓰는 속성만 다시 적습니다.
const Mask = MaskedView as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement; children: ReactNode }
>;

/**
 * `text`의 글자 모양 안에만 `paint`를 칠합니다. 배치와 크기는 글자 그대로이고, 스크린리더는 글자를 한 번만
 * 읽습니다.
 */
export function TextMask({ text, paint }: { text: ReactNode; paint: ReactNode }) {
  return (
    <View>
      <View style={styles.invisible}>{text}</View>
      <Mask
        {...hiddenFromReader}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        maskElement={<View>{text}</View>}
      >
        {paint}
      </Mask>
    </View>
  );
}

const styles = StyleSheet.create({ invisible: { opacity: 0 } });
