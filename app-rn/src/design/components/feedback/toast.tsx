import { createContext, use, useCallback, useEffect } from 'react';
import { Keyboard, StyleSheet, TextInput, useWindowDimensions } from 'react-native';
import Animated, {
  measure,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, motion, radii, space } from '../../tokens/gen/tokens';
import { useBottomBarInset } from '../frame/bottom-bar-inset';

import { LiveAnnouncement } from './live-announcement';
import { SeepPresence } from './seep-presence';
import { type ToastAnchorSpot, useToastScope } from './toast-anchor';

/** 아래에 붙은 것과의 간격, 화면 좌우로 남기는 여백. */
export const toastGaps = { above: 16, side: 20 } as const;

export interface ToastContent {
  /** 문구. 두 줄까지입니다. */
  readonly message: string;
  readonly icon?: IconName | undefined;
  readonly testID?: string | undefined;
}

export interface ToastRequest extends ToastContent {
  /** 화면 아래끝에서 토스트 아래끝까지의 거리. `anchor`가 있으면 그 자리를 잴 때까지만 씁니다. */
  readonly bottom: number;
  readonly anchor?: ToastAnchorSpot | undefined;
}

export const ShowToastContext = createContext<(request: ToastRequest) => void>(() => undefined);

/**
 * 토스트를 보이는 함수를 줍니다. 한 번에 하나만 보이고, 부른 화면이 바로 닫혀도 끝까지 보입니다.
 *
 * 화면 아래에 붙은 것 중 가장 위의 것에서 16 위에 뜹니다(V51): 아래 고정 버튼(`ToastAnchor`), 탭 바와 광고 배너,
 * 안전 영역이나 키보드 순서입니다. 누르는 동작은 담지 않습니다.
 */
export function useToast(): (message: string, options?: Omit<ToastContent, 'message'>) => void {
  const show = use(ShowToastContext);
  const scope = useToastScope();
  const bar = useBottomBarInset();
  const { bottom: safeArea } = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  return useCallback(
    (message, options) => {
      const base = Math.max(bar || safeArea, keyboardHeight(screen));
      const request = { ...options, message, bottom: base + toastGaps.above };
      const anchor = scope.current();
      const box = anchor?.ref.current;
      if (!anchor || !box) {
        show(request);
        return;
      }
      // 부른 화면이 곧 닫혀도 자리가 남도록 지금 잽니다.
      box.measure((_x, _y, _width, _height, _left, top) => {
        show({ ...request, bottom: screen - top + toastGaps.above, anchor });
      });
    },
    [show, scope, bar, safeArea, screen],
  );
}

/** 키보드가 가린 높이. RN은 다 내려간 뒤에야 사라졌다고 하므로, 초점이 풀려 내려가는 중이면 없는 것으로 봅니다. */
function keyboardHeight(screen: number): number {
  const isUp = Keyboard.isVisible() && Boolean(TextInput.State.currentlyFocusedInput());
  const keyboard = isUp ? Keyboard.metrics() : undefined;
  return keyboard ? screen - keyboard.screenY : 0;
}

/** 떠 있는 토스트 하나. 잠시 뒤 `onExpire`를, 사라지면 `onGone`을 부릅니다. */
export function FloatingToast({
  request,
  present,
  onExpire,
  onGone,
}: {
  request: ToastRequest;
  present: boolean;
  onExpire: () => void;
  onGone: () => void;
}) {
  const { anchor } = request;
  const { height: screen } = useWindowDimensions();
  const bottom = useSharedValue(request.bottom);

  useEffect(() => {
    const timer = setTimeout(onExpire, motion.toastHold);
    return () => {
      clearTimeout(timer);
    };
    // 처음 보일 때부터 한 번만 셉니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrameCallback(() => {
    if (!anchor?.isMounted.value) return;
    const box = measure(anchor.ref);
    if (box) bottom.value = screen - box.pageY + toastGaps.above;
  }, anchor !== undefined);
  const lifted = useAnimatedStyle(() => ({ transform: [{ translateY: -bottom.value }] }));

  return (
    <Animated.View pointerEvents="none" style={[styles.place, lifted]}>
      <SeepPresence present={present} onGone={onGone}>
        <ToastPill {...request} />
      </SeepPresence>
    </Animated.View>
  );
}

/** 토스트의 모습(`toast`): 반전색 알약. */
export function ToastPill({ message, icon, testID }: ToastContent) {
  const { colors } = useTheme();
  const maxWidth = useWindowDimensions().width - toastGaps.side * 2;
  return (
    <LiveAnnouncement
      label={message}
      role="status"
      testID={testID}
      style={[styles.pill, { maxWidth, backgroundColor: colors.inverseBg }]}
    >
      {icon && (
        <AppIcon name={icon} size={iconSizes.s16} weight="regular" color={colors.inverseFg} />
      )}
      <AppText type="bodyUi" color={colors.inverseFg} numberOfLines={2} style={styles.message}>
        {message}
      </AppText>
    </LiveAnnouncement>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    left: toastGaps.side,
    right: toastGaps.side,
    bottom: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s16,
    paddingHorizontal: space.s16,
    paddingVertical: space.s12,
    borderRadius: radii.full,
  },
  message: { flexShrink: 1 },
});
