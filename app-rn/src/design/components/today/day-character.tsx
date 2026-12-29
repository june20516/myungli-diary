import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ReaderGroupName } from '../../elements/reader-group';
import { AppText } from '../../text/app-text';
import { dayKindBadgeColors } from '../../theme/day-kind-colors';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonChip, SkeletonTextLines } from '../feedback/skeleton';
import type { EvidenceLinkProps } from '../sentence/depth-link';
import { RenderedTextView } from '../sentence/rendered-text-view';

import type { components } from '@/core/api/gen/schema';
import { plainTextOf } from '@/core/api/rendered-text';

type Schemas = components['schemas'];

/** 날의 성격의 치수(`day-character` `parts`). 배지 높이는 최소값입니다. */
export const dayCharacter = {
  badgeHeight: 26,
  badgePadding: 10,
  reasonGap: space.s8,
  skeleton: { badgeWidth: 72, reasonWidth: 0.8 },
} as const;

/** 날의 성격 배지와 이유 한 줄(`day-character`). 배지와 이유는 한 번에 읽고, 근거 진입점만 따로 읽습니다. */
export function DayCharacter({
  kind,
  label,
  reason,
  evidence,
}: {
  kind: Schemas['DayKind'];
  /** 날의 성격 이름. */
  label: string;
  reason?: Schemas['RenderedText'] | undefined;
  /** 이유 끝에 붙는 근거 진입점. */
  evidence?: EvidenceLinkProps | undefined;
}) {
  const { colors } = useTheme();
  const reasonText = reason ? plainTextOf(reason) : '';
  return (
    <View>
      <ReaderGroupName label={reasonText === '' ? label : `${label}, ${reasonText}`} />
      <View {...hiddenFromReader}>
        <DayCharacterBadge kind={kind} label={label} />
      </View>
      {reason && reasonText !== '' && (
        <View testID="day-character-reason" style={styles.reason}>
          <RenderedTextView
            text={reason}
            type="captionLg"
            color={colors.textSecondary}
            hanjaFallback
            hidesTextFromReader
            evidence={evidence}
          />
        </View>
      )}
    </View>
  );
}

/** 날의 성격 배지(`day-character` `badge`). 공유 이미지도 씁니다. */
export function DayCharacterBadge({ kind, label }: { kind: Schemas['DayKind']; label: string }) {
  const { bg, fg, border } = dayKindBadgeColors(useTheme().colors, kind);
  return (
    <View testID="day-character-badge" style={[styles.badge, { backgroundColor: bg }]}>
      <AppText type="labelMd" color={fg}>
        {label}
      </AppText>
      {border !== undefined && (
        <View testID="day-character-border" style={[styles.border, { borderColor: border }]} />
      )}
    </View>
  );
}

/** 불러오는 중: 배지와 이유 한 줄. */
export const DayCharacterSkeleton = ({ index = 0 }: { index?: number }) => (
  <View style={styles.skeleton}>
    <SkeletonChip
      width={dayCharacter.skeleton.badgeWidth}
      height={dayCharacter.badgeHeight}
      index={index}
    />
    <SkeletonTextLines
      type="captionLg"
      width={dayCharacter.skeleton.reasonWidth}
      index={index + 1}
    />
  </View>
);

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: dayCharacter.badgeHeight,
    paddingHorizontal: dayCharacter.badgePadding,
    borderRadius: radii.full,
  },
  // 위에 겹쳐 배지의 크기를 바꾸지 않습니다.
  border: { ...StyleSheet.absoluteFill, borderWidth: 1, borderRadius: radii.full },
  reason: { marginTop: dayCharacter.reasonGap },
  skeleton: { gap: dayCharacter.reasonGap },
});
