import type { ReactNode } from 'react';
import { type DimensionValue, View, type ViewProps } from 'react-native';
import Svg from 'react-native-svg';

/**
 * 정한 크기 그대로 그리는 벡터 그림. `react-native-svg`는 숫자 크기의 소수를 버리므로(15.8은 15), 크기는 바깥
 * 상자가 갖고 그림은 상자를 채웁니다.
 */
export function Vector({
  width,
  height,
  viewBox,
  testID,
  children,
}: Pick<ViewProps, 'testID'> & {
  width: DimensionValue;
  height: number;
  viewBox?: string;
  children: ReactNode;
}) {
  return (
    <View testID={testID} style={{ width, height }}>
      <Svg
        width="100%"
        height="100%"
        {...(viewBox !== undefined && { viewBox })}
        style={{ overflow: 'visible' }}
      >
        {children}
      </Svg>
    </View>
  );
}
