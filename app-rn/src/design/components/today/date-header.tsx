import type { ReactNode, Ref } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import { ReaderGroupName } from '../../elements/reader-group';
import { clearHitSlop, verticalHitSlop } from '../../interaction/hit-slop';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';
import { HanjaTag, hanjaTagSizes } from '../sentence/hanja-tag';

import type { GanjiText } from '@/core/l10n/saju-labels';

/** 날짜 머리의 치수(`date-header` `parts`). */
export const dateHeader = {
  metaMarginTop: space.s2,
  metaGap: space.s8,
  trailingGap: space.s12,
  skeletonWidth: 0.5,
} as const;

/** 덕일 알약. */
export interface DateHeaderVirtue {
  /** 원 안의 한자. */
  readonly glyph: string;
  readonly label: string;
  /** 그 덕의 풀이 시트를 엽니다. */
  readonly onPress?: SheetPress;
}

/** 날짜 머리(`date-header`). 날짜, 음력, 일진을 제목 하나로 읽고, 덕일과 `trailing`은 따로 읽습니다. */
export function DateHeader({
  solar,
  lunar,
  iljin,
  virtues = [],
  trailing,
  headingRef,
}: {
  /** 날짜와 요일. */
  solar: string;
  lunar?: string | undefined;
  /** 그날 시트에는 없습니다. */
  iljin?: GanjiText | undefined;
  /** 오늘 화면에만 있습니다. */
  virtues?: readonly DateHeaderVirtue[];
  /** 오른쪽 끝의 날의 성격 태그. 그날 시트에만 있습니다. */
  trailing?: ReactNode;
  /** 읽는 제목. 시트가 열릴 때 초점을 옮길 자리입니다. */
  headingRef?: Ref<ViewHandle>;
}) {
  const { colors } = useTheme();
  const { frames, box, inlineRef } = useInlineFrames();
  const spoken = [solar, lunar, iljin?.spoken].filter((text) => text !== undefined);
  const hasMeta = spoken.length > 1 || virtues.length > 0;
  return (
    <WithTrailing trailing={trailing}>
      <ReaderGroupName ref={headingRef} role="heading" label={spoken.join(', ')} />
      <AppText {...hiddenFromReader} type="subtitle">
        {solar}
      </AppText>
      {hasMeta && (
        <View {...box} testID="date-header-meta" style={styles.meta}>
          {lunar !== undefined && (
            <AppText {...hiddenFromReader} type="captionLg" color={colors.textSecondary}>
              {lunar}
            </AppText>
          )}
          {iljin && (
            <AppText
              {...hiddenFromReader}
              type="captionLg"
              color={colors.textSecondary}
              hanjaFallback
            >
              {iljin.shown}
            </AppText>
          )}
          <Virtues {...{ virtues, frames, inlineRef }} />
        </View>
      )}
    </WithTrailing>
  );
}

/** 덕일 알약들. 앞의 글자와 함께 줄을 바꾸므로 감싸는 상자를 배치에 넣지 않습니다. */
function Virtues({
  virtues,
  frames,
  inlineRef,
}: { virtues: readonly DateHeaderVirtue[] } & Pick<
  ReturnType<typeof useInlineFrames>,
  'frames' | 'inlineRef'
>) {
  const slop = verticalHitSlop(hanjaTagSizes.compact.height);
  return (
    <>
      {virtues.map(({ label, ...virtue }, index) => {
        const earlier = virtues.slice(0, index).map((other) => frames[other.label]);
        return (
          <View key={label} ref={inlineRef(label)} collapsable={false} style={styles.virtue}>
            <HanjaTag
              {...virtue}
              label={label}
              tone="good"
              size="compact"
              hitSlop={clearHitSlop(slop, frames[label], earlier)}
            />
          </View>
        );
      })}
    </>
  );
}

/** 날짜 묶음과 오른쪽 끝의 태그. 한 줄에 들어가지 않으면 태그를 아래 왼쪽으로 내립니다. */
const WithTrailing = ({
  trailing,
  style,
  children,
}: {
  trailing: ReactNode;
  /** 날짜 묶음의 모양. */
  style?: ViewStyle;
  children: ReactNode;
}) => {
  const dates = (
    <View testID="date-header-dates" style={[styles.dates, style]}>
      {children}
    </View>
  );
  if (!trailing) return dates;
  return (
    <View testID="date-header-row" style={styles.row}>
      {dates}
      {trailing}
    </View>
  );
};

/** 불러오는 중: 기기가 아는 날짜는 바로 보이고, 음력과 일진 줄만 뼈입니다. */
export const DateHeaderSkeleton = ({
  solar,
  trailing,
  index = 0,
}: {
  /** 없으면 날짜 줄도 뼈입니다. */
  solar?: string;
  trailing?: ReactNode;
  index?: number;
}) => {
  // 태그가 있으면 날짜 묶음이 글자만큼만 넓어, 뼈의 폭을 묶음에 줍니다.
  const skeletonWidth = trailing ? 1 : dateHeader.skeletonWidth;
  return (
    <WithTrailing trailing={trailing} {...(trailing && { style: styles.skeletonDates })}>
      {solar === undefined ? (
        <SkeletonTextLines type="subtitle" width={skeletonWidth} index={index} />
      ) : (
        <AppText type="subtitle">{solar}</AppText>
      )}
      <View style={styles.metaSkeleton}>
        <SkeletonTextLines type="captionLg" width={skeletonWidth} index={index + 1} />
      </View>
    </WithTrailing>
  );
};

const styles = StyleSheet.create({
  dates: { maxWidth: '100%' },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: dateHeader.trailingGap,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: dateHeader.metaGap,
    marginTop: dateHeader.metaMarginTop,
  },
  virtue: { maxWidth: '100%' },
  skeletonDates: { minWidth: `${String(dateHeader.skeletonWidth * 100)}%` as const },
  metaSkeleton: { marginTop: dateHeader.metaMarginTop },
});
