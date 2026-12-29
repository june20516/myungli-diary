import { createContext, type ReactNode, use } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { isBoldTextOnAndroid } from '../../../modules/text-scale';
import { useAccessibilitySetting } from '../interaction/motion-prefs';

/** 기기의 "볼드체 텍스트" 설정. 켜지면 모든 글을 굵게(700) 그립니다. */
export const BoldTextContext = createContext(false);

export const useBoldText = (): boolean => use(BoldTextContext);

/** 기기 설정을 읽어 아래에 줍니다. */
export function BoldTextProvider({ children }: { children: ReactNode }) {
  const isBold = useAccessibilitySetting('boldTextChanged', readBoldText, isBoldTextOnAndroid());
  return <BoldTextContext value={isBold}>{children}</BoldTextContext>;
}

const readBoldText = (): Promise<boolean> =>
  Platform.OS === 'android'
    ? Promise.resolve(isBoldTextOnAndroid())
    : AccessibilityInfo.isBoldTextEnabled();
