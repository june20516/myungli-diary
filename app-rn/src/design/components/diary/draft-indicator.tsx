import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, space } from '../../tokens/gen/tokens';
import { BreathingDots } from '../action/breathing-dots';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SeepOnChange } from '../feedback/seep-presence';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 초안이 있는 곳: 기기에 저장됨, 보내는 중, server에 저장됨. */
export type DraftState = 'local' | 'saving' | 'saved';

/** 초안 표시의 치수(`draft-indicator` `parts`). 점은 아이콘 한 칸에 셋이 들어가게 정했습니다. */
export const draftIndicator = {
  gap: space.s4,
  countGap: space.s8,
  dots: { size: 3, gap: 2 },
} as const;

/** 초안 저장 상태(`draft-indicator`). 상태가 바뀔 때만 스미고, 좁으면 상태 글자만 말줄임합니다. */
export function DraftIndicator({
  state,
  label,
  length,
  slotId,
}: {
  state: DraftState;
  /** 상태 글자. 스크린리더는 이것만 읽습니다. */
  label: string;
  /** 본문 글자 수. 없으면 그리지 않습니다. */
  length?: number | undefined;
  slotId?: SlotId;
}) {
  const { colors } = useTheme();
  const { diaryEditLengthCount } = useMessages();
  const color = colors.textSecondary;
  return (
    <LiveAnnouncement label={label} role="status" testID={slotId} style={styles.shrinks}>
      <SeepOnChange changeKey={state} style={styles.shrinks}>
        <View style={styles.row}>
          {state === 'saving' ? (
            <BreathingDots color={color} {...draftIndicator.dots} />
          ) : (
            <AppIcon
              name={state === 'local' ? 'cloud' : 'check'}
              size={iconSizes.s16}
              color={color}
            />
          )}
          <AppText type="captionMd" color={color} numberOfLines={1} style={styles.shrinks}>
            {label}
          </AppText>
          {length !== undefined && (
            <AppText
              type="captionMd"
              color={color}
              numberOfLines={1}
              ellipsizeMode="clip"
              style={styles.count}
            >
              {diaryEditLengthCount({ count: length })}
            </AppText>
          )}
        </View>
      </SeepOnChange>
    </LiveAnnouncement>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: draftIndicator.gap },
  shrinks: { flexShrink: 1 },
  count: {
    marginStart: draftIndicator.countGap - draftIndicator.gap,
    fontVariant: ['tabular-nums'],
  },
});
