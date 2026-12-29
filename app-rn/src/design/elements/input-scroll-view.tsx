import {
  type ComponentRef,
  createContext,
  type ReactNode,
  use,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from 'react';
import { Platform, type StyleProp, TextInput, View, type ViewStyle } from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewRef,
  KeyboardController,
  KeyboardEvents,
} from 'react-native-keyboard-controller';

import { useMotionPrefs } from '../interaction/motion-prefs';
import { motion, space } from '../tokens/gen/tokens';

import { CARET_ROOM } from './keyboard-dismiss';

type Revealed = ComponentRef<typeof View>;

const RevealContext = createContext<((target: Revealed) => Promise<void>) | null>(null);

/** 요소의 아래끝이 스크롤 뷰의 아래끝에 오게 스크롤하는 함수. 다 움직이면 끝납니다. */
export function useRevealInScroll(): (target: Revealed) => Promise<void> {
  const reveal = use(RevealContext);
  if (!reveal) throw new Error('InputScrollView 안에서 써야 합니다');
  return reveal;
}

/** 커서와 키보드 사이에 두는 거리. */
export const CARET_OFFSET = space.s20 + CARET_ROOM;
/** 입력 칸의 위끝에서 첫 줄의 커서 아래끝까지. 가장 큰 글자에서도 들어가는 높이입니다. */
const FIRST_LINE = space.s48;

/**
 * 입력 칸이 있는 화면의 스크롤 뷰. 커서를 키보드와 내리기 버튼 위에 두고, 끌면 키보드를 내립니다.
 *
 * 칸 밖을 누를 때 초점을 푸는 일은 `KeyboardDismissHost`가 하므로 스크롤 뷰는 누름을 가로채지 않습니다.
 */
export function InputScrollView({
  footerHeight = 0,
  keyboardOverlapOffset = 0,
  contentContainerStyle,
  testID,
  children,
}: {
  /** 키보드 위에 따라 올라와 이 스크롤 뷰를 덮는 버튼 자리의 높이. */
  footerHeight?: number;
  /** 스크롤 뷰와 겹치지 않는 키보드의 높이. 아래 안전 영역까지 내려간 버튼 자리만큼 겹침이 줄어듭니다. */
  keyboardOverlapOffset?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}) {
  const { reduceMotion } = useMotionPrefs();
  const scroll = useRef<KeyboardAwareScrollViewRef>(null);
  const content = useRef<Revealed>(null);
  const viewportHeight = useRef(0);
  const offset = useRef(0);

  const reveal = useMemo(
    () => async (target: Revealed) => {
      if (!content.current) return;
      const box = await boxWithin(content.current, target);
      if (!box) return;
      const y = Math.max(0, box.top + box.height - viewportHeight.current);
      // 이미 그 자리면 기다리지 않습니다.
      if (Math.abs(y - offset.current) < 1) return;
      scroll.current?.scrollTo({ y, animated: !reduceMotion });
      if (!reduceMotion) await wait(motion.medium);
    },
    [reduceMotion],
  );

  const revealFirstLine = async () => {
    // 알림이 온 순간에는 키보드만큼의 아래 여백이 아직 없어 끝까지 스크롤되지 않습니다.
    await nextFrame();
    const input = TextInput.State.currentlyFocusedInput();
    if (!content.current || !input) return;
    const box = await boxWithin(content.current, input);
    if (!box) return;
    const caretBottom = box.top + Math.min(box.height, FIRST_LINE);
    const covered = KeyboardController.state().height - keyboardOverlapOffset;
    const y = caretBottom + CARET_OFFSET - (viewportHeight.current - covered);
    if (y > offset.current) scroll.current?.scrollTo({ y, animated: !reduceMotion });
  };
  const onKeyboardShown = useEffectEvent(() => void revealFirstLine());
  // Android는 빈 칸에 초점이 가면 커서 자리를 알리지 않아, `KeyboardAwareScrollView`가 그 칸으로 스크롤하지 않습니다.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = KeyboardEvents.addListener('keyboardDidShow', () => {
      onKeyboardShown();
    });
    return () => {
      subscription.remove();
    };
  }, []);
  const revealWhenKeyboardStays = () => {
    if (Platform.OS === 'android' && KeyboardController.isVisible()) void revealFirstLine();
  };

  return (
    <RevealContext value={reveal}>
      <KeyboardAwareScrollView
        ref={scroll}
        testID={testID}
        bottomOffset={CARET_OFFSET + footerHeight}
        extraKeyboardSpace={-keyboardOverlapOffset}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="always"
        onScroll={({ nativeEvent }) => {
          offset.current = nativeEvent.contentOffset.y;
        }}
        onLayout={({ nativeEvent }) => {
          viewportHeight.current = nativeEvent.layout.height;
        }}
      >
        <View
          ref={content}
          collapsable={false}
          onFocus={revealWhenKeyboardStays}
          style={contentContainerStyle}
        >
          {children}
        </View>
      </KeyboardAwareScrollView>
    </RevealContext>
  );
}

/** `content` 안에서 `target`의 자리. 화면에서 사라져 재지 못하면 null입니다. */
const boxWithin = (content: Revealed, target: Revealed) =>
  new Promise<{ top: number; height: number } | null>((resolve) => {
    target.measureLayout(
      content,
      (_left, top, _width, height) => {
        resolve({ top, height });
      },
      () => {
        resolve(null);
      },
    );
  });

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

const wait = (duration: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, duration);
  });
