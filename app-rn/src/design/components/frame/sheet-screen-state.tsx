import type { ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { failedWithoutValue, ScreenState } from '../feedback/screen-state';

/** 시트 안의 `ScreenState`. 오류는 시트를 가장 높이 펼쳐 놓습니다. */
export function SheetScreenState<T>(props: ComponentProps<typeof ScreenState<T>>) {
  const { height } = useWindowDimensions();
  return (
    <View style={[styles.fits, failedWithoutValue(props.state) && { height }]}>
      <ScreenState {...props} />
    </View>
  );
}

const styles = StyleSheet.create({ fits: { flexShrink: 1 } });
