import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { OHAENG_TEXT_SCALE_MAX } from '../../elements/ohaeng';
import { type TimeOfDay, TimeOfDayIcon } from '../../elements/time-of-day-icon';
import { AppText } from '../../text/app-text';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { TextScaleLimit } from '../../text/text-scale';
import { type InlineFrames, useInlineFrames } from '../../text/use-inline-frames';
import { ohaengColorsOf } from '../../theme/ohaeng-colors';
import { useTheme } from '../../theme/theme';
import { type ColorTokens, iconSizes, radii, space } from '../../tokens/gen/tokens';

/** 24시간 띠의 치수(`lucky-card` `parts.timeBand`). 머리와 칸의 높이는 최소값입니다. */
export const timeBand = {
  /** 시간 시트에서 본문과 띠 사이. */
  sheetGap: space.s20,
  head: { height: 24, iconSize: iconSizes.s16, iconGap: space.s4, gapBelow: space.s16 },
  cell: { count: 12, height: 30, gap: space.s2, radius: radii.xs },
  now: { lineWidth: 2, overhang: 6, tagPaddingX: space.s4 },
  tick: { gapAbove: space.s8, dayWordGap: space.s4, minGap: space.s8, rowGap: space.s2 },
  /** 띠 글자가 따르는 기기 글자 배율의 상한(V126). */
  textScaleMax: OHAENG_TEXT_SCALE_MAX,
} as const;

/** 고른 시진의 고리: 시트를 연 칩이 고른 칸(`opened`)과 다른 칩이 고른 칸(`other`, V124). */
export const timeBandRings = {
  opened: { ringWidth: 2, gapWidth: 2, labelWeight: '700' },
  other: { ringWidth: 1, gapWidth: 2, labelWeight: undefined },
} as const;

type RingKind = keyof typeof timeBandRings;

/** 시진 하나. */
export interface TimeBandCell {
  /** 시진 이름 한 글자. 영어에서는 지지 한자입니다. */
  readonly label: string;
  readonly period: TimeOfDay;
  /** 낮이나 밤의 행운 시간으로 고른 시진인지. */
  readonly isChosen: boolean;
}

/** 띠 아래의 눈금. */
export interface TimeBandTick {
  readonly time: string;
  /** 다른 날이면 시각 앞에 붙는 "어제"나 "내일". */
  readonly dayWord?: string | undefined;
}

export interface TimeBandProps {
  /** 띠의 순서대로 열두 칸. 낮과 밤은 각각 이어져 있습니다. */
  cells: readonly TimeBandCell[];
  /** 시트를 연 칩. */
  opened: TimeOfDay;
  headNames: Readonly<Record<TimeOfDay, string>>;
  /** 지금. 띠의 시간 밖이면 없습니다. */
  now?: { readonly fraction: number; readonly label: string } | undefined;
  ticks: Readonly<Record<TickPlace, TimeBandTick>>;
}

type TickPlace = 'start' | 'boundary' | 'end';

/** 눈금을 놓는 순서. 자리가 모자라면 뒤의 것이 아랫줄로 내려갑니다. */
const tickOrder = ['start', 'end', 'boundary'] as const satisfies readonly TickPlace[];

const headLine = { type: 'captionMd' } as const satisfies LineStyle;
const smallLine = { type: 'captionSm' } as const satisfies LineStyle;

/** 글자의 제 폭을 재려고 넉넉히 준 폭. */
const ROOM = 1000;

/**
 * 시간 칩 시트의 24시간 띠(`timeBand`, V117). 칩과 시트 본문이 같은 정보를 말하므로 스크린리더에서는 숨깁니다.
 */
export const TimeBand = (props: TimeBandProps) => (
  <View {...hiddenFromReader} testID="time-band">
    <TextScaleLimit max={timeBand.textScaleMax}>
      <Band {...props} />
    </TextScaleLimit>
  </View>
);

function Band({ cells, opened, headNames, now, ticks }: TimeBandProps) {
  const { frames, box, inlineRef } = useInlineFrames();
  const width = frames.cells?.width ?? 0;
  const headGap = useHeadGap(now !== undefined);
  const firstPeriod = cells[0]?.period ?? 'day';
  const firstLength = cells.filter(({ period }) => period === firstPeriod).length;
  return (
    <View {...box} collapsable={false}>
      <View style={[styles.heads, { marginBottom: headGap }]}>
        <Head period={firstPeriod} names={headNames} cellCount={firstLength} />
        <Head
          period={firstPeriod === 'day' ? 'night' : 'day'}
          names={headNames}
          cellCount={cells.length - firstLength}
        />
      </View>
      <View ref={inlineRef('cells')} collapsable={false} style={styles.cells}>
        {cells.map((cell, index) => (
          <Cell key={index} {...cell} ring={ringOf(cell, opened)} />
        ))}
        {now && (
          <Now {...now} width={width} tagWidth={frames.now?.width ?? 0} tagRef={inlineRef('now')} />
        )}
      </View>
      <Ticks
        ticks={ticks}
        boundary={firstLength / cells.length}
        width={width}
        frames={frames}
        inlineRef={inlineRef}
      />
    </View>
  );
}

const ringOf = ({ isChosen, period }: TimeBandCell, opened: TimeOfDay): RingKind | undefined => {
  if (!isChosen) return undefined;
  return period === opened ? 'opened' : 'other';
};

/** 머리 아래 간격. 큰 글자에서 지금 꼬리표가 머리에 닿을 때만 늘어납니다. */
function useHeadGap(hasNow: boolean): number {
  const { head, now } = timeBand;
  const { height: nameHeight } = useLineMetrics(headLine);
  const { height: tagHeight } = useLineMetrics(smallLine);
  if (!hasNow) return head.gapBelow;
  const contentHeight = Math.max(head.iconSize, nameHeight);
  const spaceBelowContent = Math.max(0, head.height - contentHeight) / 2;
  return Math.max(head.gapBelow, tagHeight + now.overhang - spaceBelowContent);
}

function Head({
  period,
  names,
  cellCount,
}: {
  period: TimeOfDay;
  names: TimeBandProps['headNames'];
  cellCount: number;
}) {
  const { colors } = useTheme();
  return (
    <View testID={`time-band-head-${period}`} style={[styles.head, { flex: cellCount }]}>
      <TimeOfDayIcon period={period} />
      <AppText {...headLine} color={colors.textSecondary} numberOfLines={1} style={styles.headName}>
        {names[period]}
      </AppText>
    </View>
  );
}

function Cell({ label, period, ring }: TimeBandCell & { ring: RingKind | undefined }) {
  const { colors } = useTheme();
  const { bg, fg } = ohaengColorsOf(colors, period === 'day' ? 'earth' : 'water');
  const look = ring && timeBandRings[ring];
  const inset = look ? look.ringWidth + look.gapWidth : 0;
  return (
    <View testID="time-band-cell" style={styles.cell}>
      {/* 칸에 여백을 주면 폭이 고르지 않으므로 고리와 채움을 겹쳐 그립니다. */}
      {look && (
        <View
          testID={`time-band-ring-${ring}`}
          style={[
            styles.ring,
            {
              borderWidth: look.ringWidth,
              borderColor: ringColor(colors, ring),
              backgroundColor: colors.bgSheet,
            },
          ]}
        />
      )}
      <View
        testID="time-band-fill"
        style={[
          styles.fill,
          {
            inset,
            borderRadius: Math.max(0, timeBand.cell.radius - inset),
            backgroundColor: bg,
          },
        ]}
      />
      <AppText
        {...smallLine}
        color={fg}
        hanjaFallback
        numberOfLines={1}
        ellipsizeMode="clip"
        {...(look?.labelWeight && { weight: look.labelWeight })}
      >
        {label}
      </AppText>
    </View>
  );
}

const ringColor = (colors: ColorTokens, ring: RingKind) =>
  ring === 'opened' ? colors.actionPrimary : colors.textSecondary;

type InlineRef = ReturnType<ReturnType<typeof useInlineFrames>['inlineRef']>;

/** 지금 줄과 꼬리표. 띠의 끝 가까이에서는 꼬리표만 안쪽으로 밀립니다. */
function Now({
  fraction,
  label,
  width,
  tagWidth,
  tagRef,
}: {
  fraction: number;
  label: string;
  width: number;
  tagWidth: number;
  tagRef: InlineRef;
}) {
  const { colors } = useTheme();
  const leftOf = (itemWidth: number) => leftWithin(width, fraction, itemWidth);
  return (
    <>
      <View
        testID="time-band-now-line"
        style={[
          styles.nowLine,
          { left: leftOf(timeBand.now.lineWidth), backgroundColor: colors.textPrimary },
        ]}
      />
      <View testID="time-band-now-tag" style={[styles.nowTagRoom, { left: leftOf(tagWidth) }]}>
        <View
          ref={tagRef}
          collapsable={false}
          style={[styles.nowTag, { backgroundColor: colors.inverseBg }]}
        >
          <AppText {...smallLine} color={colors.inverseFg} style={styles.digits}>
            {label}
          </AppText>
        </View>
      </View>
    </>
  );
}

/** 시작은 왼쪽, 끝은 오른쪽, 낮과 밤의 경계는 그 자리 가운데의 눈금. */
function Ticks({
  ticks,
  boundary,
  width,
  frames,
  inlineRef,
}: {
  ticks: TimeBandProps['ticks'];
  /** 경계가 띠의 어디인지(0~1). */
  boundary: number;
  width: number;
  frames: InlineFrames;
  inlineRef: (key: string) => InlineRef;
}) {
  const { colors } = useTheme();
  const { height } = useLineMetrics(smallLine);
  const fractions: Record<TickPlace, number> = { start: 0, boundary, end: 1 };
  const spans = tickOrder.map((place) => {
    const tickWidth = frames[place]?.width ?? 0;
    const left = leftWithin(width, fractions[place], tickWidth);
    return { left, right: left + tickWidth };
  });
  const rows = tickRows(spans);
  const topOf = (row: number) => row * (height + timeBand.tick.rowGap);
  return (
    <View style={[styles.ticks, { height: topOf(Math.max(...rows)) + height }]}>
      {tickOrder.map((place, index) => {
        const { time, dayWord } = ticks[place];
        return (
          <View
            key={place}
            testID={`time-band-tick-${place}`}
            style={[styles.tickRoom, { left: spans[index]?.left, top: topOf(rows[index] ?? 0) }]}
          >
            <View ref={inlineRef(place)} collapsable={false} style={styles.tick}>
              {dayWord !== undefined && (
                <AppText {...smallLine} color={colors.textSecondary}>
                  {dayWord}
                </AppText>
              )}
              <AppText {...smallLine} color={colors.textSecondary} style={styles.digits}>
                {time}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** `width` 폭의 `fraction` 자리에 가운데를 두되, 양 끝을 넘지 않는 왼쪽 자리. */
const leftWithin = (width: number, fraction: number, itemWidth: number): number =>
  Math.max(0, Math.min(width * fraction - itemWidth / 2, width - itemWidth));

interface Span {
  readonly left: number;
  readonly right: number;
}

/** 앞에서부터, 이미 놓인 눈금과 충분히 떨어지는 가장 위 줄을 고릅니다(V126). */
export function tickRows(spans: readonly Span[]): number[] {
  const { minGap } = timeBand.tick;
  const rows: number[] = [];
  spans.forEach((span, index) => {
    const isTaken = (row: number) =>
      spans
        .slice(0, index)
        .some(
          (other, order) =>
            rows[order] === row &&
            span.left < other.right + minGap &&
            other.left < span.right + minGap,
        );
    let row = 0;
    while (isTaken(row)) row += 1;
    rows.push(row);
  });
  return rows;
}

const { head, cell, now, tick } = timeBand;

const styles = StyleSheet.create({
  heads: { flexDirection: 'row', gap: cell.gap },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: head.iconGap,
    minHeight: head.height,
  },
  headName: { flexShrink: 1 },
  cells: { flexDirection: 'row', gap: cell.gap },
  cell: { flex: 1, minHeight: cell.height, alignItems: 'center', justifyContent: 'center' },
  ring: { ...StyleSheet.absoluteFill, borderRadius: cell.radius },
  fill: { position: 'absolute' },
  nowLine: {
    position: 'absolute',
    top: -now.overhang,
    bottom: -now.overhang,
    width: now.lineWidth,
  },
  nowTagRoom: {
    position: 'absolute',
    bottom: '100%',
    width: ROOM,
    marginBottom: now.overhang,
    alignItems: 'flex-start',
  },
  nowTag: { paddingHorizontal: now.tagPaddingX, borderRadius: radii.full },
  digits: { fontVariant: ['tabular-nums'] },
  ticks: { marginTop: tick.gapAbove },
  tickRoom: { position: 'absolute', width: ROOM, alignItems: 'flex-start' },
  tick: { flexDirection: 'row', gap: tick.dayWordGap },
});
