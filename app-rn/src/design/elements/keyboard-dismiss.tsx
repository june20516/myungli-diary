import { createContext, type ReactNode, use, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import {
  KeyboardEvents,
  KeyboardStickyView,
  useKeyboardState,
} from 'react-native-keyboard-controller';

import { useTheme } from '../theme/theme';
import { iconSizes, radii, shadows, space } from '../tokens/gen/tokens';

import { AppIcon } from './app-icon';

import { useMessages } from '@/core/l10n/messages-context';

/** 키보드 내리기 버튼의 치수(`keyboard.dismiss`). */
export const keyboardDismiss = {
  diameter: 44,
  aboveKeyboard: space.s12,
  end: space.s20,
} as const;

/** 커서 줄이 버튼에 가리지 않게 키보드 위에 비워 둘 높이. */
export const CARET_ROOM = keyboardDismiss.diameter + keyboardDismiss.aboveKeyboard;

/** 지금 누름이 입력 칸의 것이라고 뿌리에 알립니다. */
const KeepFocusContext = createContext<() => void>(() => undefined);

/**
 * 입력 칸의 초점을 앱 전체에서 풀어 줍니다(`keyboard.dismiss`, V68, V83). 앱에 하나, 모든 화면과 시트의 바깥에
 * 둡니다.
 *
 * 키보드가 보이는 동안 그 위에 내리기 버튼을 띄우고, 입력 칸(`InputTapRegion`) 밖을 누르면 초점을 풉니다(F-013).
 * 밖의 버튼은 초점을 풀면서 눌리기도 하므로, 입력 칸이 있는 스크롤 뷰는 `InputScrollView`를 씁니다.
 */
export function KeyboardDismissHost({ children }: { children: ReactNode }) {
  const keepsFocus = useRef(false);
  const keepFocus = useMemo(
    () => () => {
      keepsFocus.current = true;
    },
    [],
  );
  return (
    <KeepFocusContext value={keepFocus}>
      <View
        testID="keyboard-dismiss-host"
        // 누름은 안쪽부터 차례로 알려지므로 입력 칸이 먼저 말합니다.
        onTouchStart={() => {
          if (!keepsFocus.current) blurInput();
          keepsFocus.current = false;
        }}
        style={styles.host}
      >
        {children}
        <FloatingButton />
      </View>
    </KeepFocusContext>
  );
}

/** 눌러도 입력 칸의 초점이 풀리지 않는 자리. 입력 칸과, 쓰는 도중에 누르는 버튼을 감쌉니다. */
export const InputTapRegion = ({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) => (
  <View onTouchStart={use(KeepFocusContext)} style={style}>
    {children}
  </View>
);

function FloatingButton() {
  const isVisible = useIsKeyboardStaying();
  const { colors } = useTheme();
  const { keyboardDismiss: label } = useMessages();
  if (!isVisible) return null;
  return (
    <KeyboardStickyView style={styles.floating}>
      <InputTapRegion>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={blurInput}
          style={[styles.button, { backgroundColor: colors.bgSheet }]}
        >
          <AppIcon name="caretDown" size={iconSizes.s20} weight="regular" />
        </Pressable>
      </InputTapRegion>
    </KeyboardStickyView>
  );
}

/** 키보드가 보이고 내려가는 중이 아닌지. `useKeyboardState`는 다 내려간 뒤에야 숨었다고 알립니다. */
function useIsKeyboardStaying(): boolean {
  const isVisible = useKeyboardState((keyboard) => keyboard.isVisible);
  const [isLeaving, setIsLeaving] = useState(false);
  useEffect(() => {
    const subscriptions = [
      KeyboardEvents.addListener('keyboardWillHide', () => {
        setIsLeaving(true);
      }),
      KeyboardEvents.addListener('keyboardWillShow', () => {
        setIsLeaving(false);
      }),
    ];
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  }, []);
  return isVisible && !isLeaving;
}

const blurInput = () => {
  TextInput.State.currentlyFocusedInput()?.blur();
};

const styles = StyleSheet.create({
  host: { flex: 1 },
  floating: {
    position: 'absolute',
    end: keyboardDismiss.end,
    bottom: keyboardDismiss.aboveKeyboard,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: keyboardDismiss.diameter,
    height: keyboardDismiss.diameter,
    borderRadius: radii.full,
    boxShadow: shadows.raised,
  },
});
