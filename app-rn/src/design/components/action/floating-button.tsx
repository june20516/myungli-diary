import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radii, shadows, space } from '../../tokens/gen/tokens';
import { ToastAnchor } from '../feedback/toast-anchor';

import { primaryButtonHeights } from './primary-button';

/** 떠 있는 버튼 아래 목록의 아래 여백. 마지막 줄이 버튼 위까지 올라옵니다. */
export const FLOATING_BUTTON_LIST_INSET = primaryButtonHeights.regular + space.s16 * 2;

/** 목록 위에 떠 있는 주 버튼(`primary-button` `floating`). 토스트는 이 버튼 위에 뜹니다. */
export function FloatingButton({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: space.s16 + bottom }]}>
      <ToastAnchor style={styles.raised}>{children}</ToastAnchor>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: space.s20, right: space.s20 },
  raised: { borderRadius: radii.md, boxShadow: shadows.raised },
});
