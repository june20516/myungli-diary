import { BlurView } from 'expo-blur';
import { View } from 'react-native';

import type { BackdropBlurProps } from './backdrop-props';

/** `BackdropBlur` 뒤로 비칠 화면. iOS는 OS가 뒤를 알아서 흐리므로 그냥 view입니다. */
export const BackdropSource = View;

/** iOS에서 표준편차 1을 내는 `expo-blur`의 세기. 재서 맞춘 값입니다. */
const INTENSITY_PER_SIGMA = 2.5;

/** 뒤에 있는 화면을 흐립니다. iOS에는 반경을 정하는 공개 API가 없어 OS 흐림의 세기로 맞춥니다(AQ7-A12). */
export const BackdropBlur = ({ sigma, scheme, ...props }: BackdropBlurProps) => (
  <BlurView {...props} tint={scheme} intensity={sigma * INTENSITY_PER_SIGMA} />
);
