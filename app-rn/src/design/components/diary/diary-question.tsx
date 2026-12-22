import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { IconName } from '../../elements/icon-names';
import { InputTapRegion } from '../../elements/keyboard-dismiss';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { iconSizes, space } from '../../tokens/gen/tokens';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SeepPresence } from '../feedback/seep-presence';

import { diaryPaper, Quote } from './diary-paper';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 쓰는 중 질문 자리의 치수(`diary-editor` `edit`의 `question`). */
export const diaryQuestion = {
  actionsGap: space.s8,
  action: { target: 44, iconSize: iconSizes.s20 },
  detached: { minHeight: 44, iconGap: space.s4 },
} as const;

export interface DiaryQuestionProps {
  text: string;
  /** 질문을 뗐는지. 떼면 질문 대신 권유 줄이 보입니다(D116). */
  isDetached?: boolean;
  /** 다음 질문으로 바꿉니다. 후보가 하나뿐이거나 고치는 중이면 없습니다. */
  onSwap?: (() => void) | undefined;
  onDetach?: (() => void) | undefined;
  /** 권유 줄을 눌러 질문을 다시 붙입니다. 없으면 권유 줄을 누를 수 없습니다. */
  onAttach?: (() => void) | undefined;
  slotIds?: { question?: SlotId; remove?: SlotId; attach?: SlotId };
}

/**
 * 쓰는 중 질문 자리(`guideStates`). 붙은 질문과 권유 줄이 같은 자리에서 스미며 바뀝니다. 높이는 새 모습으로 바로
 * 바뀝니다.
 *
 * 바뀌면 누른 버튼이 사라지므로 스크린리더 초점을 새 모습의 첫 요소로 옮깁니다. 본문의 입력 초점과 키보드는 그대로입니다.
 */
export function DiaryQuestion({
  text,
  isDetached = false,
  onSwap,
  onDetach,
  onAttach,
  slotIds = {},
}: DiaryQuestionProps) {
  const first = useRef<ViewHandle>(null);
  const isLive = useAnnouncesChange(text, isDetached);
  const lastDetached = useRef(isDetached);
  useEffect(() => {
    if (lastDetached.current === isDetached) return;
    lastDetached.current = isDetached;
    if (first.current) AccessibilityInfo.sendAccessibilityEvent(first.current, 'focus');
  }, [isDetached]);

  return (
    <InputTapRegion style={styles.guide}>
      <SeepPresence
        present={!isDetached}
        animateInitial={false}
        testID="diary-question-attached"
        style={isDetached && styles.leaving}
      >
        <Leaving isLeaving={isDetached}>
          <View style={styles.attached}>
            <View style={styles.question}>
              <Quote>
                <LiveAnnouncement
                  {...(!isDetached && { ref: first })}
                  label={text}
                  role="status"
                  isLive={isLive}
                  testID={slotIds.question}
                >
                  <SwappingText text={text} />
                </LiveAnnouncement>
              </Quote>
            </View>
            {(onSwap ?? onDetach) && (
              <QuestionActions onSwap={onSwap} onDetach={onDetach} removeSlotId={slotIds.remove} />
            )}
          </View>
        </Leaving>
      </SeepPresence>
      <SeepPresence
        present={isDetached}
        animateInitial={false}
        testID="diary-question-detached"
        style={!isDetached && styles.leaving}
      >
        <Leaving isLeaving={!isDetached}>
          <DetachedLine
            {...(isDetached && { ref: first })}
            onPress={onAttach}
            slotId={slotIds.attach}
          />
        </Leaving>
      </SeepPresence>
    </InputTapRegion>
  );
}

/** 사라지는 모습. 누를 수도 읽을 수도 없습니다. */
const Leaving = ({ isLeaving, children }: { isLeaving: boolean; children: ReactNode }) => (
  <View collapsable={false} {...(isLeaving && { ...hiddenFromReader, pointerEvents: 'none' })}>
    {children}
  </View>
);

/**
 * 바뀐 질문을 알릴지. 떼거나 다시 붙인 순간에는 초점이 옮겨 가며 읽으므로 알리지 않고, 질문을 바꾸면 다시 알립니다.
 */
function useAnnouncesChange(text: string, isDetached: boolean): boolean {
  const [last, setLast] = useState({ text, isDetached, isLive: true });
  if (last.isDetached !== isDetached) setLast({ text, isDetached, isLive: false });
  else if (last.text !== text) setLast({ text, isDetached, isLive: true });
  return last.isLive;
}

/** 바꾼 질문은 앞 질문과 겹쳐 스밉니다. 동작 줄이기에서는 바로 바뀝니다. */
function SwappingText({ text }: { text: string }) {
  const { colors } = useTheme();
  const { reduceMotion } = useMotionPrefs();
  const [shown, setShown] = useState([{ id: 0, text }]);
  const current = shown.at(-1);
  if (current && current.text !== text) {
    setShown([...(reduceMotion ? [] : shown), { id: current.id + 1, text }]);
  }
  return shown.map((item) => {
    const isCurrent = item === current;
    return (
      <SeepPresence
        key={item.id}
        present={isCurrent}
        animateInitial={item.id > 0 && !reduceMotion}
        onGone={() => {
          setShown((items) => items.filter(({ id }) => id !== item.id));
        }}
        style={!isCurrent && styles.leaving}
      >
        <AppText type="sentenceBody" size={diaryPaper.question.size} color={colors.textSecondary}>
          {item.text}
        </AppText>
      </SeepPresence>
    );
  });
}

/** 질문 바꾸기와 떼기. 아이콘을 질문 첫 줄 가운데에 맞춥니다. */
function QuestionActions({
  onSwap,
  onDetach,
  removeSlotId,
}: Pick<DiaryQuestionProps, 'onSwap' | 'onDetach'> & { removeSlotId?: SlotId | undefined }) {
  const { diaryEditQuestionSwap, diaryEditGuideRemove } = useMessages();
  const { height } = useLineMetrics({ type: 'sentenceBody', size: diaryPaper.question.size });
  const iconTop = Math.max(0, (height - diaryQuestion.action.iconSize) / 2);
  return (
    <View style={styles.actions}>
      {onSwap && (
        <QuestionAction
          icon="arrowsClockwise"
          label={diaryEditQuestionSwap}
          onPress={onSwap}
          iconTop={iconTop}
          testID="diary-question-swap"
        />
      )}
      {onDetach && (
        <QuestionAction
          icon="x"
          label={diaryEditGuideRemove}
          onPress={onDetach}
          iconTop={iconTop}
          testID={removeSlotId ?? 'diary-question-remove'}
        />
      )}
    </View>
  );
}

function QuestionAction({
  icon,
  label,
  onPress,
  iconTop,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  iconTop: number;
  testID: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.action, { paddingTop: iconTop }]}
    >
      <AppIcon name={icon} size={diaryQuestion.action.iconSize} color={colors.textSecondary} />
    </Pressable>
  );
}

/** 질문을 뗀 자리의 권유 줄(V102). 줄 전체를 누르면 그날 기본 질문이 다시 붙습니다. */
function DetachedLine({
  onPress,
  slotId,
  ref,
}: {
  onPress?: (() => void) | undefined;
  slotId?: SlotId | undefined;
  ref?: Ref<ViewHandle>;
}) {
  const { colors } = useTheme();
  const { diaryEditGuideAttach, diaryEditGuideAttachHint } = useMessages();
  const { size } = diaryPaper.question;
  return (
    <Pressable
      {...(ref && { ref })}
      testID={slotId}
      accessibilityRole="button"
      accessibilityLabel={diaryEditGuideAttach}
      accessibilityHint={diaryEditGuideAttachHint}
      disabled={!onPress}
      onPress={onPress}
      style={styles.detached}
    >
      <AppText type="sentenceBody" size={size} color={colors.inviteFg} style={styles.invitation}>
        {diaryEditGuideAttach}
      </AppText>
      <AppIcon name="chatTeardropDots" size={iconSizeBeside(size)} color={colors.inviteFg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 사라지는 모습은 새 모습의 높이 안에서 잘립니다.
  guide: { overflow: 'hidden' },
  leaving: { position: 'absolute', top: 0, start: 0, end: 0 },
  attached: { flexDirection: 'row', alignItems: 'flex-start', gap: diaryQuestion.actionsGap },
  question: { flex: 1 },
  actions: { flexDirection: 'row' },
  action: {
    alignItems: 'center',
    width: diaryQuestion.action.target,
    height: diaryQuestion.action.target,
  },
  detached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: diaryQuestion.detached.iconGap,
    minHeight: diaryQuestion.detached.minHeight,
  },
  invitation: { flexShrink: 1 },
});
