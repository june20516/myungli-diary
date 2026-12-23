import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { PrimaryButton } from '../action/primary-button';
import { LinkLabel } from '../sentence/link-label';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 잠금 안내의 치수. 명세(`lockPanel`)와 다른 값은 원래 앱을 따릅니다. */
export const evidenceLockPanel = {
  /** 시트 안쪽 여백으로 나가는 거리이자 안쪽 여백. */
  bleedX: space.s20,
  paddingTop: space.s16,
  paddingBottom: space.s24,
  headIconSize: iconSizes.s16,
  headGap: 6,
  rewardGap: 6,
  ctaGap: space.s12,
  unavailableGap: space.s8,
  passGap: space.s12,
} as const;

export const evidenceLockSlots = {
  head: 'evidence-sheet.lock.head',
  reward: 'evidence-sheet.lock.reward',
  cta: 'evidence-sheet.lock.cta',
  unavailable: 'evidence-sheet.lock.unavailable',
  pass: 'evidence-sheet.lock.pass',
} as const satisfies Record<string, SlotId>;

/**
 * 근거가 잠긴 상태.
 *
 * - `locked`: 광고를 보고 열 수 있습니다.
 * - `lockedNoAd`: 지금 볼 광고가 없습니다.
 * - `unlocking`: 광고를 본 뒤 열렸는지 확인하는 중입니다.
 */
export type EvidenceLock = 'locked' | 'lockedNoAd' | 'unlocking';

/** 근거 시트 아래에 고정되는 잠금 안내(`lockPanel`). 광고 보상 고지는 늘 광고 버튼보다 먼저 보입니다. */
export function EvidenceLockPanel({
  lock,
  onWatchAd,
  onPass,
}: {
  lock: EvidenceLock;
  /** 없으면 버튼이 꺼집니다. */
  onWatchAd?: (() => void) | undefined;
  /** 광고 제거권 화면을 엽니다. */
  onPass?: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const messages = useMessages();
  return (
    <View
      testID="evidence-lock-panel"
      style={[styles.panel, { backgroundColor: colors.bgSheet, borderTopColor: colors.line }]}
    >
      <View testID={evidenceLockSlots.head} style={styles.head}>
        <AppIcon
          name="lockSimple"
          size={evidenceLockPanel.headIconSize}
          weight="regular"
          color={colors.statusFg}
        />
        <AppText type="labelLg" style={styles.headText}>
          {messages.evidenceSheetLockHead}
        </AppText>
      </View>
      <AppText
        testID={evidenceLockSlots.reward}
        type="captionLg"
        color={colors.textSecondary}
        style={styles.reward}
      >
        {messages.evidenceSheetLockReward}
      </AppText>
      <View style={styles.cta}>
        <PrimaryButton
          testID={evidenceLockSlots.cta}
          label={messages.evidenceSheetLockCta}
          busyLabel={messages.evidenceSheetA11yChecking}
          loading={lock === 'unlocking'}
          onPress={lock === 'lockedNoAd' ? undefined : onWatchAd}
        />
      </View>
      {lock === 'lockedNoAd' && (
        <AppText
          testID={evidenceLockSlots.unavailable}
          type="captionLg"
          color={colors.textSecondary}
          style={styles.unavailable}
        >
          {messages.evidenceSheetLockUnavailable}
        </AppText>
      )}
      {onPass && <PassLink onPress={onPass} />}
    </View>
  );
}

function PassLink({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const { evidenceSheetLockPass } = useMessages();
  const { height } = useLineMetrics({ type: 'labelMd' });
  return (
    <InkPressable
      testID={evidenceLockSlots.pass}
      accessibilityRole="link"
      accessibilityLabel={evidenceSheetLockPass}
      onPress={onPress}
      hitSlop={verticalHitSlop(height)}
      inkColor={colors.actionPrimary}
      borderRadius={radii.xs}
      style={styles.pass}
    >
      <LinkLabel
        label={evidenceSheetLockPass}
        type="labelMd"
        color={colors.actionPrimary}
        textAlign="center"
      />
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: evidenceLockPanel.bleedX,
    paddingTop: evidenceLockPanel.paddingTop,
    paddingBottom: evidenceLockPanel.paddingBottom,
    borderTopWidth: 1,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: evidenceLockPanel.headGap },
  headText: { flexShrink: 1 },
  reward: { marginTop: evidenceLockPanel.rewardGap },
  cta: { marginTop: evidenceLockPanel.ctaGap },
  unavailable: { marginTop: evidenceLockPanel.unavailableGap, textAlign: 'center' },
  pass: { marginTop: evidenceLockPanel.passGap, alignSelf: 'center' },
});
