import { requireOptionalNativeModule } from 'expo';

const nativeModule = requireOptionalNativeModule<{
  scale(size: number): number;
  isBoldText(): boolean;
  fitEllipsis(viewTag: number): Promise<void>;
}>('TextScale');

/**
 * Android의 글자 설정을 곱한 크기(dp). Android 14부터는 큰 글자일수록 덜 키우므로 배율 하나로 나타낼 수 없고,
 * RN은 그 값을 JS에 주지 않습니다. iOS에는 없습니다.
 */
export const scaleForAndroid = nativeModule?.scale.bind(nativeModule);

/**
 * Android의 "굵은 텍스트" 설정이 켜져 있는지. 켜져 있으면 RN이 글을 알맞게 두껍게 그리도록 글꼴도 준비합니다.
 * 설정이 바뀌면 화면이 새로 만들어집니다. iOS에는 없습니다.
 */
export const isBoldTextOnAndroid = (): boolean => nativeModule?.isBoldText() ?? false;

/**
 * Android의 글 view가 말줄임표의 자리를 실제 글꼴로 잡게 합니다. RN은 기본 글꼴의 폭으로 잡아, 그보다 넓은
 * 말줄임표의 끝이 잘립니다. iOS에는 없습니다.
 */
export const fitEllipsisOnAndroid = nativeModule?.fitEllipsis.bind(nativeModule);
