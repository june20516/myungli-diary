import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBanner } from './ad-banner';
import { FrameSurface } from './frame-surface';
import { TabBar, type TabBarProps } from './tab-bar';

/**
 * 하단 틀: 탭 바와 그 위의 광고 배너를 한 바탕으로 묶습니다. 위끝의 선은 배너가 보이면 배너 위에, 아니면 탭 바
 * 위에 하나만 둡니다.
 */
export function BottomBar({
  hasAdSlot,
  canShowAds,
  onHeightChange,
  ...tabs
}: TabBarProps & {
  /** 배너 자리가 있는 화면인지(탭 첫 화면). */
  hasAdSlot: boolean;
  /** 광고 동의를 받았고 광고 제거 기간이 아닌지. */
  canShowAds: boolean;
  /** 안전 영역까지 더한 전체 높이가 바뀔 때. 화면이 맨 아래 여백을 맞춥니다. */
  onHeightChange?: (height: number) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [isAdVisible, setIsAdVisible] = useState(false);
  return (
    <View
      testID="bottom-bar"
      onLayout={({ nativeEvent }) => {
        onHeightChange?.(nativeEvent.layout.height);
      }}
    >
      <FrameSurface style={{ paddingBottom: bottom }}>
        {hasAdSlot && <AdBanner isEnabled={canShowAds} onVisibleChange={setIsAdVisible} />}
        <TabBar {...tabs} hasTopLine={!(hasAdSlot && isAdVisible)} />
      </FrameSurface>
    </View>
  );
}
