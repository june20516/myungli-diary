import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InputScrollView } from '../../elements/input-scroll-view';
import { standard } from '../../interaction/frames';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { motion, radii, space } from '../../tokens/gen/tokens';
import { PrimaryButton } from '../action/primary-button';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SeepPresence } from '../feedback/seep-presence';
import { ToastAnchor } from '../feedback/toast-anchor';
import { useLastDefined } from '../feedback/use-last-defined';

import { FieldErrorLine } from './field-error-line';

import type { ScreenId, SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 입력 단계의 치수(`input-step`). */
export const inputStep = {
  paddingX: space.s20,
  progressHeight: 3,
  questionTop: space.s24,
  inputTop: space.s24,
  /** 머리말 위아래. */
  prefaceGap: space.s24,
  helpTop: space.s8,
  errorTop: space.s8,
  /** 맨 아래 버튼과 아래 안전 영역(키보드가 열리면 키보드) 사이(V106). */
  bottomGap: space.s16,
  /** 주 버튼과 두 번째 버튼 사이. */
  secondaryActionGap: space.s16,
} as const;

interface StepAction {
  label: string;
  /** 없으면 꺼집니다. */
  onPress: (() => void) | undefined;
  slotId?: SlotId | undefined;
}

export interface InputStepProps {
  screenId: ScreenId;
  question: string;
  /** 온보딩의 단계(1부터). 있으면 맨 위에 진행 막대를 보입니다. */
  progress?: { step: number; stepCount: number } | undefined;
  /** 입력하기 전에 읽을 소개. 글은 `StepNote`로 씁니다. */
  preface?: ReactNode;
  /** 입력 부품. */
  children: ReactNode;
  help?: string | undefined;
  helpSlotId?: SlotId | undefined;
  /** 있으면 오류 줄이 나타나고 주 버튼이 꺼집니다. */
  error?: string | undefined;
  errorSlotId?: SlotId | undefined;
  /** 주 버튼. 고르면 바로 넘어가는 단계(`birthplace`의 도시)는 두지 않습니다. */
  action?: (StepAction & { isLoading?: boolean }) | undefined;
  /** 건너뛸 수 있는 단계의 두 번째 버튼. */
  secondaryAction?: StepAction | undefined;
}

/**
 * 질문 하나를 묻는 화면의 틀(`input-step`). 버튼은 화면 바닥이나 키보드 위에 붙고 나머지는 스크롤됩니다. 아래
 * 안전 영역을 스스로 비우고, 앱 바는 화면이 둡니다.
 */
export function InputStep({
  screenId,
  question,
  progress,
  preface,
  children,
  help,
  helpSlotId,
  error,
  errorSlotId,
  action,
  secondaryAction,
}: InputStepProps) {
  const { bottom: safeBottom } = useSafeAreaInsets();
  const [actionsHeight, setActionsHeight] = useState(0);
  return (
    <View style={styles.screen}>
      {progress && <ProgressBar {...progress} />}
      <View style={styles.screen}>
        <InputScrollView
          footerHeight={action ? actionsHeight - safeBottom : 0}
          keyboardOverlapOffset={safeBottom}
          contentContainerStyle={[
            styles.content,
            !action && { paddingBottom: inputStep.bottomGap + safeBottom },
          ]}
        >
          <AppText
            type="title"
            accessibilityRole="header"
            testID={`${screenId}.question.head`}
            style={styles.question}
          >
            {question}
          </AppText>
          {preface !== undefined && <View style={styles.preface}>{preface}</View>}
          {children}
          {help !== undefined && (
            <View style={styles.help}>
              <StepNote text={help} slotId={helpSlotId} />
            </View>
          )}
          <ErrorLine text={error} slotId={errorSlotId} />
        </InputScrollView>
      </View>
      {action && (
        <StepActions
          action={error === undefined ? action : { ...action, onPress: undefined }}
          secondaryAction={secondaryAction}
          safeBottom={safeBottom}
          onChangeHeight={setActionsHeight}
        />
      )}
    </View>
  );
}

/** 도움말과 머리말의 글. */
export function StepNote({ text, slotId }: { text: string; slotId?: SlotId | undefined }) {
  const { colors } = useTheme();
  return (
    <AppText type="captionLg" color={colors.textSecondary} testID={slotId}>
      {text}
    </AppText>
  );
}

function ErrorLine({ text, slotId }: { text: string | undefined; slotId: SlotId | undefined }) {
  const shown = useLastDefined(text) ?? '';
  return (
    <SeepPresence present={text !== undefined} style={styles.error}>
      <LiveAnnouncement role="alert" label={shown} testID={slotId}>
        <FieldErrorLine text={shown} />
      </LiveAnnouncement>
    </SeepPresence>
  );
}

/** 아래 버튼들. 키보드가 열리면 함께 키보드 위로 올라갑니다. */
function StepActions({
  action,
  secondaryAction,
  safeBottom,
  onChangeHeight,
}: {
  action: StepAction & { isLoading?: boolean };
  secondaryAction: StepAction | undefined;
  safeBottom: number;
  onChangeHeight: (height: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <KeyboardStickyView offset={{ opened: safeBottom }}>
      <View
        testID="input-step-actions"
        onLayout={({ nativeEvent }) => {
          onChangeHeight(nativeEvent.layout.height);
        }}
        // 키보드가 열리면 스크롤되는 내용 위에 놓이므로 바탕을 채웁니다.
        style={[
          styles.actions,
          { paddingBottom: inputStep.bottomGap + safeBottom, backgroundColor: colors.bgBase },
        ]}
      >
        <ToastAnchor style={styles.buttons}>
          <PrimaryButton
            label={action.label}
            onPress={action.onPress}
            loading={action.isLoading ?? false}
            testID={action.slotId}
          />
          {secondaryAction && (
            <PrimaryButton
              variant="quiet"
              label={secondaryAction.label}
              onPress={secondaryAction.onPress}
              testID={secondaryAction.slotId}
            />
          )}
        </ToastAnchor>
      </View>
    </KeyboardStickyView>
  );
}

/** 진행 막대. 단계마다 화면이 새로 열리므로, 앞 단계의 너비에서 이번 단계의 너비로 늘어납니다. */
function ProgressBar({ step, stepCount }: { step: number; stepCount: number }) {
  const { colors } = useTheme();
  const { inputStepProgress } = useMessages();
  const { reduceMotion } = useMotionPrefs();
  const grown = useSharedValue(0);
  useEffect(() => {
    grown.value = withTiming(1, linearTiming(reduceMotion ? 0 : motion.medium));
  }, [grown, reduceMotion]);
  const fill = useAnimatedStyle(() => ({
    width: `${String(((step - 1 + standard(grown.value)) / stepCount) * 100)}%`,
  }));
  return (
    <View
      testID="input-step-progress"
      accessible
      accessibilityLabel={inputStepProgress({ step, stepCount })}
      style={[styles.progress, { backgroundColor: colors.line }]}
    >
      <Animated.View
        testID="input-step-progress-fill"
        style={[styles.progressFill, { backgroundColor: colors.actionPrimary }, fill]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  progress: {
    height: inputStep.progressHeight,
    marginTop: space.s8,
    marginHorizontal: inputStep.paddingX,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  progressFill: { height: inputStep.progressHeight, borderRadius: radii.full },
  content: { paddingHorizontal: inputStep.paddingX, paddingBottom: space.s24 },
  question: { marginTop: inputStep.questionTop, marginBottom: inputStep.inputTop },
  preface: { marginBottom: inputStep.prefaceGap },
  help: { marginTop: inputStep.helpTop },
  error: { marginTop: inputStep.errorTop },
  actions: { paddingHorizontal: inputStep.paddingX, paddingTop: space.s8 },
  buttons: { gap: inputStep.secondaryActionGap },
});
