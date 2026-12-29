import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { ListDivider } from '../../elements/surfaces';
import { StatusTag } from '../../elements/tags';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTextScaler } from '../../text/text-scale';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { PrimaryButton } from '../action/primary-button';
import { SkeletonTextLines } from '../feedback/skeleton';

import { useMessages } from '@/core/l10n/messages-context';

/** 일정 줄의 치수(`event-row` `parts`). */
export const eventRow = {
  minHeight: 48,
  /** 그날 목록의 시각 칸과, 시각 뒤에 남기는 자리. */
  timeColumn: { width: 58, gap: space.s8 },
  listPaddingY: space.s12,
  timeWeight: '700',
  memoGap: space.s2,
  skeletonRows: 2,
  /** 요약을 한 줄로 둘 때 제목에 남겨야 하는 글자 수. 모자라면 두 줄로 내립니다. */
  minTitleChars: 4,
} as const;

interface RowProps {
  /** 없으면 누를 수 없는 표시입니다. */
  onPress?: (() => void) | undefined;
  testID?: string | undefined;
}

/** 오늘 화면의 일정 한 줄(`event-row`의 `summary`). 제목만 줄어들고 '외 N개'는 잘리지 않습니다. */
export function EventSummaryRow({
  status,
  time,
  title,
  moreCount = 0,
  ...row
}: RowProps & {
  status?: 'inProgress' | 'next' | undefined;
  /** `HH:mm`. 없으면 하루 종일입니다. */
  time?: string | undefined;
  title: string;
  /** 이 일정 말고 더 있는 일정 수. */
  moreCount?: number;
}) {
  const { colors, type } = useTheme();
  const messages = useMessages();
  const statusName =
    status &&
    { inProgress: messages.todayEventSummaryOngoing, next: messages.todayEventSummaryNext }[status];
  const timeText = time ?? messages.eventRowAllDay;
  const more = moreCount > 0 ? messages.eventRowMore({ count: moreCount }) : undefined;
  const label = labelOf(messages.eventRowLabel, { status: statusName, time: timeText, title });

  const minTitleWidth = useTextScaler()(type.bodyUi.fontSize) * eventRow.minTitleChars;
  const { frames, box, inlineRef } = useInlineFrames();
  const fixed = [frames.status, frames.time, frames.more].filter((frame) => frame !== undefined);
  const needed = fixed.reduce((sum, { width }) => sum + width + space.s8, minTitleWidth);
  const isTwoLines = frames.line !== undefined && needed > frames.line.width;

  return (
    <RowFrame
      {...row}
      label={more === undefined ? label : label + messages.a11yListSeparator + more}
    >
      <View {...box}>
        <View ref={inlineRef('line')} style={isTwoLines ? styles.twoLines : styles.oneLine}>
          <View style={[styles.lead, isTwoLines && styles.wrapping]}>
            {statusName !== undefined && (
              <View ref={inlineRef('status')}>
                <StatusTag label={statusName} />
              </View>
            )}
            <View ref={inlineRef('time')}>
              <AppText
                type="bodyUi"
                color={colors.textSecondary}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {timeText}
              </AppText>
            </View>
          </View>
          <View style={styles.titleLine}>
            <AppText
              type="bodyUi"
              color={colors.textPrimary}
              numberOfLines={1}
              style={styles.shrinks}
            >
              {title}
            </AppText>
            {more !== undefined && (
              <View ref={inlineRef('more')}>
                <AppText type="captionLg" color={colors.textSecondary}>
                  {more}
                </AppText>
              </View>
            )}
          </View>
        </View>
      </View>
    </RowFrame>
  );
}

/** 그날 일정이 모두 지났을 때의 요약(`allPast`). 개수 문장 한 줄입니다. */
export function EventsPastRow({ sentence, ...row }: RowProps & { sentence: string }) {
  const { colors } = useTheme();
  return (
    <RowFrame {...row} label={sentence}>
      <AppText type="captionLg" color={colors.textSecondary}>
        {sentence}
      </AppText>
    </RowFrame>
  );
}

/** 그날 시트의 일정 한 줄(`event-row`의 `list`). 시각, 꼬리표, 꺾쇠는 제목 첫 줄에 맞춥니다(V107). */
export function EventListRow({
  time,
  title,
  memo,
  showsDivider = true,
  ...row
}: RowProps & {
  /** `HH:mm`. 없으면 하루 종일입니다. */
  time?: string | undefined;
  title: string;
  memo?: string | undefined;
  /** 줄 아래 구분선. 마지막 줄에서는 끕니다. */
  showsDivider?: boolean;
}) {
  const { colors } = useTheme();
  const { eventRowLabel, daySheetEventAllDay } = useMessages();
  const firstLine = { minHeight: useLineMetrics({ type: 'bodyUi' }).height };
  const { frames, box, inlineRef } = useInlineFrames();
  const { width, gap } = eventRow.timeColumn;
  // 시각은 줄이지 않습니다. 커진 글자가 칸에 들어가지 않으면 제목을 다음 줄로 내립니다.
  const fitsColumn = frames.time === undefined || frames.time.width <= width - gap;
  const label = labelOf(eventRowLabel, { time: time ?? daySheetEventAllDay, title });

  return (
    <RowFrame {...row} label={label} footer={showsDivider && <ListDivider />}>
      <View {...box} style={[styles.list, fitsColumn ? styles.columns : styles.stacked]}>
        <View
          testID="event-time"
          style={[styles.timeColumn, fitsColumn && [styles.firstLine, firstLine, { width }]]}
        >
          <View ref={inlineRef('time')}>
            {time === undefined ? (
              <StatusTag label={daySheetEventAllDay} />
            ) : (
              <AppText
                type="numericTable"
                weight={eventRow.timeWeight}
                color={colors.textPrimary}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {time}
              </AppText>
            )}
          </View>
        </View>
        <View style={[styles.titleAndCaret, fitsColumn && styles.fills]}>
          <View style={styles.fills}>
            <AppText type="bodyUi" color={colors.textPrimary} numberOfLines={2}>
              {title}
            </AppText>
            {memo !== undefined && memo.trim() !== '' && (
              <AppText
                testID="event-memo"
                type="captionLg"
                color={colors.textSecondary}
                numberOfLines={1}
                style={styles.memo}
              >
                {memo}
              </AppText>
            )}
          </View>
          <View style={[styles.firstLine, firstLine]}>
            <AppIcon name="caretRight" size={iconSizes.s16} color={colors.textSecondary} />
          </View>
        </View>
      </View>
    </RowFrame>
  );
}

/** 줄의 최소 높이와 누름. 구분선까지 한 덩어리로 눌리고 읽힙니다. */
function RowFrame({
  label,
  footer,
  onPress,
  testID,
  children,
}: RowProps & { label: string; footer?: ReactNode; children: ReactNode }) {
  const content = (
    <>
      <View style={styles.row}>{children}</View>
      {footer}
    </>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <InkPressable
      accessibilityLabel={label}
      onPress={onPress}
      borderRadius={radii.sm}
      testID={testID}
    >
      {content}
    </InkPressable>
  );
}

/** 상태가 없는 줄은 틀 앞에 빈자리가 남아 다듬습니다. */
const labelOf = (
  format: (values: { status: string; time: string; title: string }) => string,
  { status = '', ...rest }: { status?: string | undefined; time: string; title: string },
): string => format({ status, ...rest }).trim();

/** 불러오는 중 요약 자리. */
export const EventSummarySkeleton = ({ index }: { index?: number }) => (
  <View style={styles.row}>
    <SkeletonTextLines {...(index !== undefined && { index })} />
  </View>
);

/** 불러오는 중 그날 목록 자리. */
export const EventListSkeleton = ({ index = 0 }: { index?: number }) =>
  Array.from({ length: eventRow.skeletonRows }, (_, row) => (
    <View key={row}>
      {row > 0 && <ListDivider />}
      <View style={styles.row}>
        <View style={[styles.list, styles.columns, styles.centered]}>
          <View style={[styles.timeColumn, { width: eventRow.timeColumn.width }]}>
            <View style={styles.timeBone}>
              <SkeletonTextLines type="numericTable" width={1} index={index + row * 2} />
            </View>
          </View>
          <View style={styles.fills}>
            <SkeletonTextLines index={index + row * 2 + 1} />
          </View>
        </View>
      </View>
    </View>
  ));

/** 그날 일정이 없을 때의 목록 자리. 더하기는 구역 머리에 있어 문장만 둡니다(V85). */
export function EventListEmpty({ message, testID }: { message: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <AppText testID={testID} type="captionLg" color={colors.textSecondary} style={styles.message}>
      {message}
    </AppText>
  );
}

/** 일정 목록만 받지 못했을 때의 자리. 없는 일정을 없다고 말하지 않습니다. */
export function EventListFailed({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.failed}>
      <EventListEmpty message={message} />
      <PrimaryButton variant="quiet" label={retryLabel} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: eventRow.minHeight, justifyContent: 'center' },
  oneLine: { flexDirection: 'row', alignItems: 'center', gap: space.s8 },
  twoLines: { gap: space.s4 },
  lead: { flexDirection: 'row', alignItems: 'center', columnGap: space.s8, rowGap: space.s4 },
  wrapping: { flexWrap: 'wrap' },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: space.s8, flexShrink: 1 },
  shrinks: { flexShrink: 1 },
  list: { paddingVertical: eventRow.listPaddingY },
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  centered: { alignItems: 'center' },
  stacked: { gap: space.s4 },
  timeColumn: { alignItems: 'flex-start' },
  timeBone: { alignSelf: 'stretch', paddingEnd: eventRow.timeColumn.gap },
  firstLine: { justifyContent: 'center' },
  titleAndCaret: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s8 },
  fills: { flex: 1 },
  memo: { marginTop: eventRow.memoGap },
  message: { textAlign: 'center' },
  failed: { gap: space.s4 },
});
