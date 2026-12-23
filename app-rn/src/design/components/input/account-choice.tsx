import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Breathing } from '../../elements/breathing';
import { ReaderGroupName } from '../../elements/reader-group';
import { haptics } from '../../interaction/haptics';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space, type TypeTokens } from '../../tokens/gen/tokens';

import { SelectionMark } from './selection-mark';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 계정 고르기의 치수(`account-choice`). */
export const accountChoice = {
  gap: space.s12,
  card: { padding: space.s16, gap: space.s8, border: 2 },
  mark: { size: 22, border: 1.5, inset: space.s16, dot: 12 },
  /** 고름 표시와 글자 사이. */
  markGap: 10,
  pill: { paddingX: space.s8, paddingY: space.s2, gap: space.s8 },
} as const;

/** 합칠 계정 하나. */
export interface AccountOption {
  /** 호칭. */
  readonly name: string;
  /** 사주 요약 한 줄. */
  readonly saju: string;
}

/** 지금 로그인한 계정과 가져올 계정. 카드도 이 순서입니다. */
export type AccountKind = 'current' | 'other';

const kinds: readonly AccountKind[] = ['current', 'other'];

/**
 * 합칠 두 계정 가운데 프로필을 남길 쪽 고르기(`account-choice`, V40). 되돌릴 수 없어 처음에는 아무것도 골라 두지
 * 않습니다.
 */
export function AccountChoice({
  options,
  selected,
  onSelect,
  label,
  slotId,
}: {
  options: Readonly<Record<AccountKind, AccountOption>>;
  selected: AccountKind | null;
  /** 없으면 고름을 잠급니다(합치는 중). 모양은 그대로입니다. */
  onSelect?: ((kind: AccountKind) => void) | undefined;
  /** 스크린리더가 읽는 묶음 이름. */
  label: string;
  slotId?: SlotId | undefined;
}) {
  const isFirst = useIsFirstChoice(selected);
  return (
    <View testID={slotId} role="radiogroup" style={styles.group}>
      <ReaderGroupName label={label} />
      {kinds.map((kind) => (
        <ChoiceCard
          key={kind}
          kind={kind}
          option={options[kind]}
          isSelected={kind === selected}
          isFirst={isFirst}
          onPress={
            onSelect &&
            (() => {
              if (kind === selected) return;
              haptics.selection();
              onSelect(kind);
            })
          }
        />
      ))}
    </View>
  );
}

/** 지금 고른 것이, 아무것도 고르지 않은 상태에서 처음 고른 것인지. */
function useIsFirstChoice(selected: AccountKind | null): boolean {
  const [choice, setChoice] = useState({ selected, previous: selected });
  if (choice.selected !== selected) setChoice({ selected, previous: choice.selected });
  return choice.previous === null;
}

function ChoiceCard({
  kind,
  option,
  isSelected,
  isFirst,
  onPress,
}: {
  kind: AccountKind;
  option: AccountOption;
  isSelected: boolean;
  isFirst: boolean;
  onPress: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const messages = useMessages();
  const kindLabel =
    kind === 'current' ? messages.accountChoiceCurrent : messages.accountChoiceOther;
  return (
    <InkPressable
      testID={`account-choice-${kind}`}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected, disabled: !onPress }}
      accessibilityLabel={[option.name, kindLabel, option.saju].join(messages.a11yListSeparator)}
      borderRadius={radii.md}
      style={[styles.card, { backgroundColor: colors.bgSheet }]}
    >
      <View style={styles.nameRow}>
        <AppText type="subtitle" style={styles.name}>
          {option.name}
        </AppText>
        <View style={[styles.pill, { borderColor: colors.line }]}>
          <AppText type="captionSm" color={colors.textSecondary}>
            {kindLabel}
          </AppText>
        </View>
      </View>
      <AppText type="captionLg" color={colors.textSecondary} style={styles.saju}>
        {option.saju}
      </AppText>
      <View style={[styles.ring, { borderColor: colors.line }]} />
      <SelectionMark
        testID="account-choice-mark"
        isSelected={isSelected}
        from={isFirst ? 'first' : 0}
      >
        <View style={[styles.selected, { borderColor: colors.actionPrimary }]} />
        <View style={[styles.ring, { borderColor: colors.actionPrimary }]}>
          <View style={[styles.dot, { backgroundColor: colors.actionPrimary }]} />
        </View>
      </SelectionMark>
    </InkPressable>
  );
}

/** 두 계정을 불러오는 중. 카드 두 장 자리가 숨쉽니다. */
export function AccountChoiceSkeleton({ slotId }: { slotId?: SlotId | undefined }) {
  const { colors } = useTheme();
  const { skeletonLabel } = useMessages();
  return (
    <View
      testID={slotId}
      accessible
      role="progressbar"
      accessibilityLabel={skeletonLabel}
      style={styles.group}
    >
      {kinds.map((kind, index) => (
        <Breathing key={kind} index={index}>
          <View
            testID="account-choice-bone"
            style={[styles.card, { backgroundColor: colors.bgSheet }]}
          >
            <BoneLine type="subtitle" width="40%" />
            <BoneLine type="captionLg" width="80%" />
          </View>
        </Breathing>
      ))}
    </View>
  );
}

/** 글 한 줄의 자리. 막대는 줄 높이의 60%입니다. */
function BoneLine({ type, width }: { type: keyof TypeTokens; width: `${number}%` }) {
  const { colors } = useTheme();
  const { exactHeight } = useLineMetrics({ type });
  return (
    <View style={[styles.boneLine, { height: exactHeight }]}>
      <View style={[styles.bone, { width, backgroundColor: colors.skeletonBone }]} />
    </View>
  );
}

const { card, mark, markGap, pill } = accountChoice;

const styles = StyleSheet.create({
  group: { gap: accountChoice.gap },
  card: {
    gap: card.gap,
    padding: card.padding,
    paddingRight: card.padding + mark.size + markGap,
    borderRadius: radii.md,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: pill.gap },
  name: { flexShrink: 1 },
  pill: {
    paddingHorizontal: pill.paddingX,
    paddingVertical: pill.paddingY,
    borderWidth: 1,
    borderRadius: radii.full,
  },
  saju: { fontVariant: ['tabular-nums'] },
  ring: {
    position: 'absolute',
    top: mark.inset,
    right: mark.inset,
    alignItems: 'center',
    justifyContent: 'center',
    width: mark.size,
    height: mark.size,
    borderWidth: mark.border,
    borderRadius: radii.full,
  },
  dot: { width: mark.dot, height: mark.dot, borderRadius: radii.full },
  selected: { ...StyleSheet.absoluteFill, borderWidth: card.border, borderRadius: radii.md },
  boneLine: { justifyContent: 'center' },
  bone: { height: '60%', borderRadius: radii.xs },
});
