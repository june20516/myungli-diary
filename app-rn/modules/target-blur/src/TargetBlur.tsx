import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

export interface TargetBlurProps extends ViewProps {
  /** 흐림의 표준편차(dp). CSS `blur()`와 Flutter `ImageFilter.blur`의 값과 같습니다. */
  sigma: number;
}

/**
 * 자식을 흐립니다. 뒤에 있는 것을 흐리는 배경 흐림과 다릅니다.
 *
 * RN의 `filter: blur`는 iOS에서 꺼진 실험 기능이고 Android 11 이하에서 그려지지 않아 쓰지 않습니다(AQ7-A3).
 */
export const TargetBlur = requireNativeView<TargetBlurProps>('TargetBlur');
