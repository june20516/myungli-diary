import { type ReactNode, type Ref, useEffect } from 'react';
import { AccessibilityInfo, Platform, type StyleProp, View, type ViewStyle } from 'react-native';

import type { ViewHandle } from '../../interaction/ink-pressable';

/**
 * 나타나거나 문장이 바뀌면 스크린리더가 초점 없이 읽는 알림. 자식은 보이는 모습이고 따로 읽지 않습니다.
 *
 * Android는 live region으로, live region이 없는 iOS는 직접 알려서 읽힙니다.
 */
export function LiveAnnouncement({
  label,
  role,
  isLive = true,
  style,
  testID,
  ref,
  children,
}: {
  label: string;
  role: 'status' | 'alert';
  /** false면 알리지 않고 초점이 왔을 때만 읽습니다. */
  isLive?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string | undefined;
  ref?: Ref<ViewHandle>;
  children?: ReactNode;
}) {
  useEffect(() => {
    if (isLive && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(label, { queue: true });
    }
  }, [label, isLive]);
  return (
    <View
      {...(ref && { ref })}
      testID={testID}
      accessible
      role={role}
      accessibilityLabel={label}
      accessibilityLiveRegion={isLive ? 'polite' : 'none'}
      style={style}
    >
      {children}
    </View>
  );
}
