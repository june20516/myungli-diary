import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { Easing, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilledIcon } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { haptics } from '../../interaction/haptics';
import { InkPressable, type ViewHandle } from '../../interaction/ink-pressable';
import { PatternView } from '../../interaction/pattern-view';
import { patterns } from '../../interaction/patterns';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { PrimaryButton, primaryButtonHeights } from '../action/primary-button';

import { useSeep } from './seep-presence';

import { useMessages } from '@/core/l10n/messages-context';

/** 고르는 확인 창. `destructive`는 되돌릴 수 없는 동작입니다. */
export interface QuestionContent {
  readonly variant: 'confirm' | 'destructive';
  readonly title: string;
  readonly body?: string | undefined;
  readonly confirm: string;
  readonly cancel: string;
  readonly testID?: string | undefined;
}

/** 읽었다는 확인만 받는 안내. 제목이 없으면 본문이 창의 이름입니다. */
export interface NoticeContent {
  readonly variant: 'notice';
  readonly title?: string | undefined;
  readonly body: string;
  readonly confirm: string;
  readonly testID?: string | undefined;
}

export type DialogContent = QuestionContent | NoticeContent;

/** 화면을 덮는 확인 창 하나. 고르면 `onAnswer`를, 사라지면 `onGone`을 부릅니다. */
export function DialogOverlay({
  content,
  present,
  onAnswer,
  onGone,
}: {
  content: DialogContent;
  present: boolean;
  onAnswer: (isConfirmed: boolean) => void;
  onGone: () => void;
}) {
  const { colors } = useTheme();
  const { sheetDismiss } = useMessages();
  const insets = useSafeAreaInsets();
  const { frame, shown } = useSeep({ present, onGone });
  const scrim = useAnimatedStyle(() => ({ opacity: scrimEase(shown.value) }));
  const name = useRef<ViewHandle>(null);
  const confirm = useRef<ViewHandle>(null);
  const cancel = () => {
    onAnswer(false);
  };

  useEffect(() => {
    if (!present) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onAnswer(false);
      return true;
    });
    return () => {
      back.remove();
    };
  }, [present, onAnswer]);

  useEffect(() => {
    // 다 나타난 뒤라야 스크린리더가 초점을 받습니다.
    const timer = setTimeout(() => {
      if (content.variant === 'notice') {
        focus(confirm.current);
        AccessibilityInfo.announceForAccessibilityWithOptions(content.body, { queue: true });
      } else {
        focus(name.current);
      }
    }, patterns.appearSeep.duration);
    return () => {
      clearTimeout(timer);
    };
  }, [content]);

  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={cancel}
      pointerEvents={present ? 'auto' : 'none'}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
        <Pressable
          testID="dialog-scrim"
          onPress={content.variant === 'destructive' ? undefined : cancel}
          accessibilityLabel={sheetDismiss}
          // Android는 뒤로 가기로 닫으므로 바깥을 읽지 않습니다.
          {...((content.variant === 'destructive' || Platform.OS === 'android') &&
            hiddenFromReader)}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={[styles.place, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <PatternView frame={frame} blurs style={styles.card}>
          <DialogCard content={content} onAnswer={onAnswer} nameRef={name} confirmRef={confirm} />
        </PatternView>
      </View>
    </View>
  );
}

const scrimEase = Easing.bezierFn(0.25, 0.1, 0.25, 1);

/** 스크린리더 초점을 옮깁니다. Android는 키보드 초점도 함께 옮깁니다. */
function focus(target: ViewHandle | null) {
  if (!target) return;
  if (Platform.OS === 'android') target.focus();
  AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

/** 확인 창의 모습(`dialog`): 제목, 본문, 버튼. */
export function DialogCard({
  content,
  onAnswer,
  nameRef,
  confirmRef,
}: {
  content: DialogContent;
  onAnswer: (isConfirmed: boolean) => void;
  /** 처음 읽을 자리(제목). */
  nameRef?: Ref<ViewHandle>;
  confirmRef?: Ref<ViewHandle>;
}) {
  const { colors } = useTheme();
  const { variant, title, body, testID } = content;
  const isDestructive = variant === 'destructive';
  const confirm = (
    <PrimaryButton
      {...(confirmRef && { ref: confirmRef })}
      testID="dialog-confirm"
      label={content.confirm}
      variant={isDestructive ? 'destructive' : 'filled'}
      showCaution={false}
      compact
      onPress={() => {
        if (isDestructive) haptics.medium();
        onAnswer(true);
      }}
    />
  );
  return (
    <View
      testID={testID}
      role="alertdialog"
      accessibilityLabel={title ?? body}
      style={[styles.panel, { backgroundColor: colors.bgSheet }]}
    >
      {title !== undefined && (
        <View
          ref={nameRef}
          accessible
          accessibilityRole="header"
          accessibilityLabel={title}
          style={styles.title}
        >
          {isDestructive && <FilledIcon name="warningCircle" size={iconSizes.s20} />}
          <AppText type="subtitle" leading="proportional" style={styles.titleText}>
            {title}
          </AppText>
        </View>
      )}
      {body !== undefined && (
        // 글이 길거나 커서 넘치면 본문만 스크롤하고 제목과 버튼은 늘 보입니다.
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={[styles.body, title !== undefined && styles.bodyBelowTitle]}
        >
          <AppText type="bodyUi" color={colors.textSecondary}>
            {body}
          </AppText>
        </ScrollView>
      )}
      <View style={styles.actions}>
        {content.variant === 'notice' ? (
          confirm
        ) : (
          <ActionPair
            labels={[content.cancel, content.confirm]}
            confirm={confirm}
            cancel={
              <CancelButton
                label={content.cancel}
                onPress={() => {
                  onAnswer(false);
                }}
              />
            }
          />
        )}
      </View>
    </View>
  );
}

/**
 * 같은 폭의 두 버튼(취소 왼쪽, 확정 오른쪽). 한 글자라도 반쪽에 한 줄로 들어가지 않으면 세로로 쌓고 확정이
 * 위입니다(V65).
 */
function ActionPair({
  labels,
  confirm,
  cancel,
}: {
  labels: readonly string[];
  confirm: ReactNode;
  cancel: ReactNode;
}) {
  const [rowWidth, setRowWidth] = useState(Infinity);
  const [labelWidth, setLabelWidth] = useState(0);
  const room = (rowWidth - space.s8) / 2 - space.s12 * 2;
  const isStacked = labelWidth > room;
  return (
    <View
      testID="dialog-actions"
      onLayout={({ nativeEvent }) => {
        setRowWidth(nativeEvent.layout.width);
      }}
      style={isStacked ? styles.stack : styles.row}
    >
      <View style={!isStacked && styles.half}>{isStacked ? confirm : cancel}</View>
      <View style={!isStacked && styles.half}>{isStacked ? cancel : confirm}</View>
      {/* 두 글자 중 긴 쪽의 폭을 잽니다. */}
      <View
        {...hiddenFromReader}
        testID="dialog-label-ruler"
        pointerEvents="none"
        onLayout={({ nativeEvent }) => {
          setLabelWidth(nativeEvent.layout.width);
        }}
        style={styles.ruler}
      >
        {labels.map((label) => (
          <AppText key={label} type="labelLg" numberOfLines={1}>
            {label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

/** 취소 버튼. 흰 창 위에서 보이도록 옅은 채움 바탕입니다(V74). */
function CancelButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <InkPressable
      testID="dialog-cancel"
      onPress={onPress}
      accessibilityLabel={label}
      borderRadius={radii.md}
      style={[styles.cancel, { backgroundColor: colors.fillSoft }]}
    >
      <AppText type="labelLg" numberOfLines={1} style={styles.cancelText}>
        {label}
      </AppText>
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  place: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  card: { flexShrink: 1, marginHorizontal: space.s24 },
  panel: { flexShrink: 1, padding: space.s24, borderRadius: radii.lg },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.s8 },
  titleText: { flex: 1 },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyBelowTitle: { marginTop: space.s8 },
  actions: { marginTop: space.s24 },
  row: { flexDirection: 'row', gap: space.s8 },
  stack: { gap: space.s8 },
  half: { flex: 1 },
  ruler: { position: 'absolute', opacity: 0 },
  cancel: {
    minHeight: primaryButtonHeights.compact,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s12,
    paddingVertical: space.s8,
    borderRadius: radii.md,
  },
  cancelText: { textAlign: 'center' },
});
