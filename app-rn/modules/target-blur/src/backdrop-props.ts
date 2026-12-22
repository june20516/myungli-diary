import type { ViewProps } from 'react-native';

export interface BackdropBlurProps extends ViewProps {
  /** 흐림의 표준편차(dp). */
  sigma: number;
  /** 뒤 화면의 밝기. iOS의 흐림은 여기에 맞춘 색을 조금 섞습니다. */
  scheme: 'light' | 'dark';
}
