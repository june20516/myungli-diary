import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import { SheetScrollContext } from '@/design/components/frame/sheet-scroll-view';

/** 시트를 열지 않고 시트의 내용만 그리는 자리. */
export function SheetContent({ children }: { children: ReactNode }) {
  const dragGesture = usePanGesture({ enabled: false });
  const offset = useSharedValue(0);
  const isLocked = useSharedValue(false);
  return (
    <SheetScrollContext value={{ dragGesture, offset, isLocked }}>
      <GestureDetector gesture={dragGesture}>
        <View style={{ flexShrink: 1 }}>{children}</View>
      </GestureDetector>
    </SheetScrollContext>
  );
}
