import { createContext, type ReactNode, use } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { GestureDetector, type PanGesture, useNativeGesture } from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  type SharedValue,
  useAnimatedProps,
  useAnimatedRef,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';

/** 시트 끌기와 그 안의 스크롤이 서로 아는 값. */
export interface SheetScroll {
  readonly dragGesture: PanGesture;
  readonly offset: SharedValue<number>;
  /** 시트가 끌리는 동안 true. 스크롤은 그 자리에 멈춥니다. */
  readonly isLocked: SharedValue<boolean>;
}

export const SheetScrollContext = createContext<SheetScroll | null>(null);

/**
 * 시트 안의 세로 스크롤. 맨 위에서 아래로 끌면 스크롤 대신 시트가 내려갑니다. 시트 안에서 넘칠 수 있는 내용은
 * `ScrollView` 대신 이것으로 감쌉니다.
 */
export function SheetScrollView({
  bleedX = 0,
  contentContainerStyle,
  testID,
  children,
}: {
  /** 내용이 좌우로 이만큼 밖에 그린 것까지 보입니다. 내용의 배치는 그대로입니다. */
  bleedX?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}) {
  const sheet = use(SheetScrollContext);
  if (!sheet) throw new Error('시트 안에서 써야 합니다');
  const { dragGesture, offset, isLocked } = sheet;
  const ref = useAnimatedRef<Animated.ScrollView>();
  const native = useNativeGesture({ simultaneousWith: dragGesture });
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    if (isLocked.value) scrollTo(ref, 0, offset.value, false);
    else offset.set(Math.max(0, contentOffset.y));
  });
  // 맨 위에서는 시트가 대신 움직이므로, OS가 내용을 더 당기는 효과를 끕니다.
  const pulls = useAnimatedProps(() => {
    const isScrolled = offset.value > 0;
    return { bounces: isScrolled, overScrollMode: isScrolled ? 'auto' : 'never' } as const;
  });
  return (
    <GestureDetector gesture={native}>
      <Animated.ScrollView
        ref={ref}
        testID={testID}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        animatedProps={pulls}
        style={{ flexGrow: 0, marginHorizontal: -bleedX }}
        contentContainerStyle={[{ paddingHorizontal: bleedX }, contentContainerStyle]}
      >
        {children}
      </Animated.ScrollView>
    </GestureDetector>
  );
}
