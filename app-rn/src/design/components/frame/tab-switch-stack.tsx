import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { tabSwitchProgress } from '../../interaction/frames';
import { patterns } from '../../interaction/patterns';
import { SurfaceActiveContext, useSurfaceActive } from '../../interaction/surface-active';

export interface TabScreen {
  readonly key: string;
  readonly content: ReactNode;
}

/**
 * 탭 화면을 겹쳐 두고 `tab.switch`로 바꿉니다(V104). 투명도만 바뀌어 동작 줄이기에서도 같습니다.
 *
 * 한 번 연 탭은 계속 그려 두어 다녀와도 상태와 스크롤 자리가 그대로입니다. 바뀌는 동안에도 새 화면만 누를 수 있고
 * 읽힙니다.
 */
export function TabSwitchStack({
  selectedKey,
  screens,
}: {
  selectedKey: string;
  screens: readonly TabScreen[];
}) {
  const [firstKey] = useState(selectedKey);
  const [openedKeys, setOpenedKeys] = useState([selectedKey]);
  if (!openedKeys.includes(selectedKey)) setOpenedKeys([...openedKeys, selectedKey]);
  return (
    <View style={styles.stack}>
      {screens
        .filter(({ key }) => openedKeys.includes(key))
        .map(({ key, content }) => (
          <TabLayer
            key={key}
            layerKey={key}
            selectedKey={selectedKey}
            startsShown={key === firstKey}
          >
            {content}
          </TabLayer>
        ))}
    </View>
  );
}

function TabLayer({
  layerKey,
  selectedKey,
  startsShown,
  children,
}: {
  layerKey: string;
  selectedKey: string;
  /** 앱을 열 때의 첫 탭은 움직이지 않고 바로 보입니다. */
  startsShown: boolean;
  children: ReactNode;
}) {
  const isSelected = layerKey === selectedKey;
  const isStackActive = useSurfaceActive();
  const opacity = useSharedValue(startsShown ? 1 : 0);
  const [isVisible, setIsVisible] = useState(isSelected);
  if (isSelected && !isVisible) setIsVisible(true);

  // 바뀌는 중에 다른 탭으로 또 바뀌면, 모든 화면이 지금 투명도에서 새로 시작합니다(A122).
  useEffect(() => {
    const target = isSelected ? 1 : 0;
    const timing = {
      duration: patterns.tabSwitch.duration,
      easing: tabSwitchProgress,
      reduceMotion: ReduceMotion.Never,
    };
    opacity.set(
      withTiming(target, timing, (isFinished) => {
        if (isFinished && target === 0) scheduleOnRN(setIsVisible, false);
      }),
    );
  }, [selectedKey, isSelected, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      testID={`tab-layer.${layerKey}`}
      collapsable={false}
      needsOffscreenAlphaCompositing
      pointerEvents={isSelected ? 'auto' : 'none'}
      {...(!isSelected && hiddenFromReader)}
      style={[StyleSheet.absoluteFill, style]}
    >
      {/* 사라지는 동안에는 앞 화면의 움직임도 이어집니다. 멈춘 채 흐려지지 않습니다. */}
      <SurfaceActiveContext value={isStackActive && isVisible}>{children}</SurfaceActiveContext>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ stack: { flex: 1 } });
