import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ErrorStateBoundary } from '../feedback/error-state-boundary';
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

/** 시트 안에서 그리다 난 오류를 그 시트에 가둡니다(AQ7-R3). 위와 같게 펼쳐 놓고, 닫으면 사라집니다. */
export function SheetErrorBoundary({ children }: { children: ReactNode }) {
  const { height } = useWindowDimensions();
  return <ErrorStateBoundary errorStyle={[styles.fits, { height }]}>{children}</ErrorStateBoundary>;
}

const styles = StyleSheet.create({ fits: { flexShrink: 1 } });
