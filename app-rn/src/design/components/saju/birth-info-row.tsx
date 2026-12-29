import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { OHAENG_TEXT_SCALE_MAX } from '../../elements/ohaeng';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { AppText } from '../../text/app-text';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { borders, radii, space } from '../../tokens/gen/tokens';
import { HanjaTag } from '../sentence/hanja-tag';

import { useMessages } from '@/core/l10n/messages-context';

/** 출생 정보 줄의 치수(`birth-info-row` `parts`). */
export const birthInfoRow = {
  rowGap: space.s8,
  divider: { width: 1, height: 16, marginX: space.s12 },
  pill: { height: 24, paddingX: space.s8, border: 1 },
  skeletonWidth: '70%',
} as const;

/** 칸 앞의 구분선이 차지하는 폭. */
const DIVIDER_ROOM = birthInfoRow.divider.width + birthInfoRow.divider.marginX * 2;

/** 태어난 시간. 시진의 지지 한자와 이름, 시각입니다. */
export interface BirthHour {
  readonly glyph: string;
  readonly name: string;
  readonly time: string;
}

/**
 * 출생 정보(`birth-info-row`, V88): 날짜, 시진, 성별 세 칸. 한 줄에 들지 않으면 칸째로 내려가고, 줄 앞에는 구분선이
 * 없습니다.
 */
export function BirthInfoRow({
  calendar,
  date,
  hour,
  gender,
}: {
  /** 달력 종류("양력", "음력 윤달"). */
  calendar: string;
  date: string;
  /** 모르면 null입니다. */
  hour: BirthHour | null;
  gender: string;
}) {
  const { timeUnknownLabel, a11yListSeparator } = useMessages();
  const spoken = [
    `${calendar} ${date}`,
    hour ? `${hour.name} ${hour.time}` : timeUnknownLabel,
    gender,
  ].join(a11yListSeparator);
  return (
    <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
      <View accessible accessibilityLabel={spoken} style={styles.clip}>
        <View {...hiddenFromReader} style={styles.cells}>
          <Cell gap={space.s4}>
            <CalendarTag label={calendar} />
            <Value>{date}</Value>
          </Cell>
          <Cell gap={space.s8}>
            {hour ? (
              <>
                <HanjaTag glyph={hour.glyph} label={hour.name} variant="ganji" />
                <Value>{hour.time}</Value>
              </>
            ) : (
              <Pill label={timeUnknownLabel} />
            )}
          </Cell>
          <Cell gap={0}>
            <Pill label={gender} />
          </Cell>
        </View>
      </View>
    </TextScaleLimit>
  );
}

function Cell({ gap, children }: { gap: number; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View testID="birth-info-cell" style={styles.cell}>
      <View
        testID="birth-info-divider"
        style={[styles.divider, { backgroundColor: colors.line }]}
      />
      <View style={[styles.content, { gap }]}>{children}</View>
    </View>
  );
}

const Value = ({ children }: { children: string }) => (
  <AppText type="labelMd" numberOfLines={1} style={styles.value}>
    {children}
  </AppText>
);

function CalendarTag({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.calendar}>
      <AppText type="captionSm" color={colors.textSecondary} numberOfLines={1}>
        {label}
      </AppText>
      <View
        style={[StyleSheet.absoluteFill, styles.calendarBorder, { borderColor: colors.line }]}
      />
    </View>
  );
}

/** 성별과 시간 모름의 알약. 색으로 성별을 나누지 않습니다. */
function Pill({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View testID="birth-info-pill" style={styles.pill}>
      <AppText type="labelMd" color={colors.tagNeutralFg} numberOfLines={1}>
        {label}
      </AppText>
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.pillBorder,
          { borderColor: colors.tagNeutralBorder },
        ]}
      />
    </View>
  );
}

export const BirthInfoRowSkeleton = (
  props: Pick<ComponentProps<typeof SkeletonBone>, 'index' | 'isStill'>,
) => <SkeletonBone width={birthInfoRow.skeletonWidth} borderRadius={radii.xs} {...props} />;

const styles = StyleSheet.create({
  // 모든 칸 앞에 구분선을 두고 줄 앞의 것만 왼쪽으로 밀어 자릅니다. 칸이 어느 줄에 놓이는지 재지 않아도 됩니다.
  clip: { overflow: 'hidden' },
  cells: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: birthInfoRow.rowGap,
    marginStart: -DIVIDER_ROOM,
  },
  cell: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  divider: {
    width: birthInfoRow.divider.width,
    height: birthInfoRow.divider.height,
    marginHorizontal: birthInfoRow.divider.marginX,
  },
  content: { flexShrink: 1, flexDirection: 'row', alignItems: 'center' },
  value: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  calendar: { paddingHorizontal: space.s4 },
  calendarBorder: { borderWidth: borders.hairline, borderRadius: radii.xs },
  pill: {
    flexShrink: 1,
    minHeight: birthInfoRow.pill.height,
    justifyContent: 'center',
    paddingHorizontal: birthInfoRow.pill.paddingX,
  },
  pillBorder: { borderWidth: birthInfoRow.pill.border, borderRadius: radii.full },
});
