import { AccessibilityInfo, Platform } from 'react-native';

import type { ViewHandle } from '../interaction/ink-pressable';

/** 스크린리더 초점을 옮깁니다. Android는 키보드 초점도 함께 옮깁니다. */
export function focusReader(target: ViewHandle | null): void {
  if (!target) return;
  if (Platform.OS === 'android') target.focus();
  AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}
