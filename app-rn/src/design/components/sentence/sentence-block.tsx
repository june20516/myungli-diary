import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { LockVeil, lockVeilLines } from '../../elements/lock-veil';
import { UnlockMarkRule } from '../../elements/unlock-mark';
import { verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { UnlockGlint, UnlockGlintScope, useGlintReplaced } from '../../interaction/unlock-glint';
import { AppText } from '../../text/app-text';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';

import type { EvidenceLinkProps } from './depth-link';
import { RenderedTextView, type TermPress } from './rendered-text-view';

import type { components } from '@/core/api/gen/schema';
import { screenHasComponent, screenIdOfSlot, type SlotId } from '@/core/ia/ia';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

type RenderedText = components['schemas']['RenderedText'];

/**
 * 문장 덩어리의 변형. `card`는 오늘 카드와 공유 이미지, 질문 카드의 큰 문장, `body`는 풀이와 일기, 설명의 본문,
 * `preview`는 일기 목록의 미리보기입니다.
 */
export const sentenceBlockVariants = {
  card: { line: { type: 'sentenceCard' }, skeletonLines: 2 },
  body: { line: { type: 'sentenceBody' }, skeletonLines: 3 },
  preview: { line: { type: 'sentenceBody', size: 14.5 }, skeletonLines: 2, maxLines: 2 },
} as const satisfies Record<string, { line: LineStyle; skeletonLines: number; maxLines?: number }>;

export type SentenceBlockVariant = keyof typeof sentenceBlockVariants;

/** 잠긴 문장을 읽는 이름의 슬롯과 문구: 구역 이름과 상태. 지금은 사주 표 용신 판정 근거에만 있습니다. */
export const lockedSentenceLabels = {
  name: { slot: 'saju-chart.yongsin.title', message: 'sajuChartYongsinTitle' },
  state: { slot: 'evidence-sheet.a11y.locked', message: 'evidenceSheetA11yLocked' },
} as const satisfies Record<string, { slot: SlotId; message: keyof Messages }>;

export interface SentenceBlockProps {
  variant: SentenceBlockVariant;
  text: RenderedText;
  /** 이 문장이 채우는 IA 슬롯. */
  slotId?: SlotId;
  /**
   * 용어를 눌렀을 때. 용어는 IA에서 `term-token`을 쓰는 화면의 슬롯일 때만 칩입니다(V28). `showsTerms`로 직접
   * 정할 수 있습니다.
   */
  onTerm?: TermPress;
  showsTerms?: boolean;
  evidence?: EvidenceLinkProps;
  /** 없으면 본문색입니다. */
  color?: string;
  /** 넘치면 말줄임합니다. `preview`는 두 줄이 기본입니다. */
  maxLines?: number;
  /** 근거를 볼 수 있어 보이게 된 문장(D118 ②, V112). 글자에 반짝임이 지나갑니다. */
  isUnlocked?: boolean;
}

/** 콘텐츠 문장 덩어리(`sentence-block`). 호칭도 server가 문장 안에 넣어 보냅니다. */
export function SentenceBlock({
  variant,
  text,
  slotId,
  onTerm,
  showsTerms,
  evidence,
  color,
  maxLines,
  isUnlocked = false,
}: SentenceBlockProps) {
  const chips = variant !== 'preview' && (showsTerms ?? usesTermToken(slotId));
  if (__DEV__ && chips && !onTerm && text.segments.some(({ term }) => term !== undefined)) {
    throw new Error(`용어를 칩으로 그리는 문장에는 onTerm이 필요합니다: ${slotId ?? variant}`);
  }
  const { line, ...defaults } = sentenceBlockVariants[variant];
  const sentence = (
    <RenderedTextView
      text={text}
      {...line}
      color={color}
      hanjaFallback
      onTerm={chips ? onTerm : undefined}
      evidence={evidence}
      maxLines={maxLines ?? ('maxLines' in defaults ? defaults.maxLines : undefined)}
    />
  );
  return (
    <View testID={slotId}>
      {isUnlocked ? <UnlockedSentence>{sentence}</UnlockedSentence> : sentence}
    </View>
  );
}

const usesTermToken = (slotId: SlotId | undefined): boolean =>
  slotId !== undefined && screenHasComponent(screenIdOfSlot(slotId), 'term-token');

/** 볼 수 있게 된 문장. 반짝임이 지나가고, 동작 줄이기면 왼쪽 세로선만 둡니다. */
const UnlockedSentence = ({ children }: { children: ReactNode }) =>
  useGlintReplaced() ? (
    <UnlockMarkRule>{children}</UnlockMarkRule>
  ) : (
    <UnlockGlintScope>
      <UnlockGlint>{children}</UnlockGlint>
    </UnlockGlintScope>
  );

/**
 * 근거를 볼 수 없어 잠긴 문장(D60). server가 준 앞부분만 또렷하고 나머지는 뜻 없는 자리값입니다. 잠긴 내용은
 * 내려받지 않습니다.
 */
export function LockedSentence({
  lead,
  onOpen,
  slotId,
}: {
  /** 문장 앞부분. */
  lead?: RenderedText;
  /** 근거 시트를 잠긴 채로 엽니다. */
  onOpen?: () => void;
  slotId?: SlotId;
}) {
  const messages = useMessages();
  const { name, state } = lockedSentenceLabels;
  return (
    <View testID={slotId} style={styles.locked}>
      <View style={styles.veil}>
        <LockVeil
          spokenTitle={messages[name.message]}
          stateLabel={messages[state.message]}
          lines={lockVeilLines.sentenceBlock}
          testID={state.slot}
          {...(lead && { lead })}
        />
      </View>
      {onOpen && <OpenLink onPress={onOpen} />}
    </View>
  );
}

/** 잠긴 문장의 "열기". 자물쇠를 앞에 두고 화살표는 없습니다(V73). */
function OpenLink({ onPress }: { onPress: () => void }) {
  const { colors, type } = useTheme();
  const { sajuChartYongsinOpen } = useMessages();
  const { height } = useLineMetrics({ type: 'labelLg' });
  return (
    <InkPressable
      accessibilityRole="link"
      accessibilityLabel={sajuChartYongsinOpen}
      onPress={onPress}
      hitSlop={verticalHitSlop(height)}
      inkColor={colors.actionPrimary}
      borderRadius={radii.xs}
      testID="saju-chart.yongsin.open"
      style={styles.open}
    >
      <AppIcon
        name="lockSimple"
        size={iconSizeBeside(type.labelLg.fontSize)}
        weight="regular"
        color={colors.actionPrimary}
        scalesWithText
      />
      <AppText type="labelLg" color={colors.actionPrimary}>
        {sajuChartYongsinOpen}
      </AppText>
    </InkPressable>
  );
}

/** 불러오는 중 문장 자리. */
export const SentenceSkeleton = ({
  variant,
  index = 0,
}: {
  variant: SentenceBlockVariant;
  index?: number;
}) => {
  const { line, skeletonLines } = sentenceBlockVariants[variant];
  return <SkeletonTextLines lines={skeletonLines} {...line} index={index} />;
};

const styles = StyleSheet.create({
  // 위로 맞춰 "열기"가 첫 줄에 옵니다.
  locked: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s12 },
  veil: { flex: 1 },
  open: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
});
