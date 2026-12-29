import { type ReactNode, useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import { ReaderGroupName } from '../../elements/reader-group';
import { ListDivider } from '../../elements/surfaces';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { cssGradient } from '../../tokens/css-gradient';
import { radii, space } from '../../tokens/gen/tokens';
import { SeepPresence } from '../feedback/seep-presence';
import { SkeletonTextLines } from '../feedback/skeleton';
import { scoreItemGlyphs } from '../sentence/hanja-glyphs';

import { VerdictScoreRow } from './score-row';

import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

type ScoreItem = components['schemas']['ScoreItem'];

/** 길흉판정의 치수(`fortune-verdict` `parts`). */
export const fortuneVerdict = {
  trackHeight: 4,
  marker: { size: 18, borderWidth: 2 },
  /** 막대 양 끝의 점수. 넘는 점수는 끝에 둡니다. */
  scoreLimit: 3,
  rowsGap: space.s12,
  toggle: { minHeight: 44, marginTop: space.s8, iconGap: space.s4 },
} as const;

export interface FortuneVerdictProps {
  /** 합한 점. */
  score: number;
  /** 내역. 없거나 비면 막대와 이름만 그리고 누를 수 없습니다. */
  items?: readonly ScoreItem[] | undefined;
  /** 항목의 이름. 모르면 undefined이고 그 줄을 그리지 않습니다. */
  nameOf: (id: string) => string | undefined;
  /** 항목의 짧은 뜻. */
  meaningOf: (id: string) => string | undefined;
  /** 내역의 태그를 눌러 뜻 시트를 엽니다. */
  onItemPress?: (item: ScoreItem) => ReturnType<SheetPress>;
  /** 이름이나 한자를 몰라 그리지 못한 항목을 알립니다. */
  onUnrenderable?: (ids: readonly string[]) => void;
}

/**
 * 길흉판정(`fortune-verdict`): 위치 막대와 세 이름, 펼치면 내역. 처음에는 접혀 있고 카드 어디를 눌러도 펼치거나
 * 접습니다(V108). 펼친 내역의 태그를 누르면 뜻 시트만 열립니다. 점수는 숫자로 보이지 않습니다.
 */
export function FortuneVerdict({
  score,
  items = [],
  nameOf,
  meaningOf,
  onItemPress,
  onUnrenderable,
}: FortuneVerdictProps) {
  const messages = useMessages();
  const [isExpanded, setIsExpanded] = useState(false);
  const label =
    messages.daySheetVerdictTitle + messages.a11yListSeparator + levelName(messages, score);

  const rows = orderedItems(items).map((item) => ({
    item,
    name: nameOf(item.id),
    glyph: scoreItemGlyphs.get(item.id),
  }));
  const drawable = rows.flatMap(({ item, name, glyph }) =>
    name === undefined || glyph === undefined ? [] : [{ item, name, glyph }],
  );
  useReportUnrenderable(
    rows
      .filter(({ name, glyph }) => name === undefined || glyph === undefined)
      .map(({ item }) => item.id),
    onUnrenderable,
  );

  if (drawable.length === 0) {
    return (
      <Card accessible accessibilityLabel={label}>
        <Track score={score} />
        <LevelNames />
      </Card>
    );
  }
  const toggle = () => {
    setIsExpanded((current) => !current);
  };
  return (
    <InkPressable
      testID="verdict-card"
      // 안의 줄을 하나씩 읽습니다. 스크린리더로는 안내 줄이 누르는 자리입니다.
      accessible={false}
      importantForAccessibility="no"
      onPress={toggle}
      borderRadius={radii.lg}
    >
      {/* 안내 줄이 카드의 아래 여백을 대신합니다. */}
      <Card style={styles.withToggle}>
        <ReaderGroupName label={label} />
        <View {...hiddenFromReader}>
          <Track score={score} />
          <LevelNames />
        </View>
        <SeepPresence present={isExpanded}>
          <View style={styles.rows}>
            {drawable.map(({ item, name, glyph }, index) => (
              <View key={`${item.id}-${String(index)}`}>
                <ListDivider />
                <VerdictScoreRow
                  glyph={glyph}
                  name={name}
                  meaning={meaningOf(item.id) ?? ''}
                  score={item.score}
                  onTagPress={onItemPress && (() => onItemPress(item))}
                />
              </View>
            ))}
          </View>
        </SeepPresence>
        <View style={styles.toggleDivider}>
          <ListDivider />
        </View>
        <Toggle isExpanded={isExpanded} onToggle={toggle} />
      </Card>
    </InkPressable>
  );
}

/** 카드를 누를 수 있다는 안내 줄. 스크린리더는 펼침 상태가 있는 단추로 읽습니다. */
function Toggle({ isExpanded, onToggle }: { isExpanded: boolean; onToggle: () => void }) {
  const { colors, type } = useTheme();
  const { daySheetVerdictCollapse, daySheetVerdictExpand } = useMessages();
  const label = isExpanded ? daySheetVerdictCollapse : daySheetVerdictExpand;
  return (
    <View
      testID={isExpanded ? 'day-sheet.verdict.collapse' : 'day-sheet.verdict.expand'}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: isExpanded }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onToggle}
      style={styles.toggle}
    >
      <AppText type="captionLg" color={colors.textSecondary} style={styles.toggleLabel}>
        {label}
      </AppText>
      <AppIcon
        name={isExpanded ? 'caretUp' : 'caretDown'}
        size={iconSizeBeside(type.captionLg.fontSize)}
        weight="regular"
        color={colors.textSecondary}
        scalesWithText
      />
    </View>
  );
}

function Card({
  style,
  children,
  ...props
}: {
  accessible?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View {...props} style={[styles.card, { backgroundColor: colors.bgBase }, style]}>
      {children}
    </View>
  );
}

/** 위치 막대. 양 끝을 표시의 반지름만큼 들여 표시가 카드 밖으로 나가지 않습니다. 표시는 움직이지 않습니다. */
function Track({ score }: { score: number }) {
  const { colors, gradients } = useTheme();
  return (
    <View style={styles.trackBox}>
      <View
        testID="verdict-track"
        style={[styles.track, { backgroundImage: cssGradient(gradients.verdictTrack) }]}
      />
      <View style={styles.markerRange}>
        <View
          testID="verdict-marker"
          style={[
            styles.marker,
            {
              start: `${String(markerPosition(score) * 100)}%` as const,
              backgroundColor: colors.bgSheet,
              borderColor: colors.actionPrimary,
            },
          ]}
        />
      </View>
    </View>
  );
}

/** 막대 아래 세 이름. */
function LevelNames() {
  const { colors } = useTheme();
  const { calendarLegendBodyCaution, calendarLegendBodyNeutral, calendarLegendBodyGood } =
    useMessages();
  const names = [
    [calendarLegendBodyCaution, 'left'],
    [calendarLegendBodyNeutral, 'center'],
    [calendarLegendBodyGood, 'right'],
  ] as const;
  return (
    <View style={styles.names}>
      {names.map(([name, textAlign]) => (
        <AppText
          key={name}
          type="captionMd"
          color={colors.textSecondary}
          style={[styles.name, { textAlign }]}
        >
          {name}
        </AppText>
      ))}
    </View>
  );
}

/** 불러오는 중 자리. 세 이름은 바로 그리고, 접힌 내역의 뼈는 두지 않습니다. */
export const FortuneVerdictSkeleton = ({ index = 0 }: { index?: number }) => (
  <Card>
    <SkeletonTextLines width={1} index={index} />
    <LevelNames />
  </Card>
);

/** 막대 위 자리(0~1). */
export function markerPosition(score: number): number {
  const { scoreLimit } = fortuneVerdict;
  return (Math.min(scoreLimit, Math.max(-scoreLimit, score)) + scoreLimit) / (2 * scoreLimit);
}

/** 내역의 차례: 더함 먼저, 뺌 다음이고 같은 부호 안은 받은 순서입니다. 0점은 뺍니다. */
export const orderedItems = (items: readonly ScoreItem[]): ScoreItem[] => [
  ...items.filter(({ score }) => score > 0),
  ...items.filter(({ score }) => score < 0),
];

/** 합한 점의 단계 이름. 달력 범례와 같은 낱말입니다. */
export function levelName(messages: Messages, score: number): string {
  if (score <= -2) return messages.calendarLegendBodyCaution;
  if (score >= 2) return messages.calendarLegendBodyGood;
  return messages.calendarLegendBodyNeutral;
}

/** 그리지 못한 항목이 바뀔 때마다 한 번 알립니다. */
function useReportUnrenderable(
  ids: readonly string[],
  report: FortuneVerdictProps['onUnrenderable'],
) {
  const key = ids.join();
  useEffect(() => {
    if (key !== '') report?.(key.split(','));
    // `report`는 그릴 때마다 새로 와도 하는 일이 같습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

const { marker, toggle, trackHeight, rowsGap } = fortuneVerdict;
const styles = StyleSheet.create({
  card: { padding: space.s16, borderRadius: radii.lg },
  withToggle: { paddingBottom: 0 },
  trackBox: { height: marker.size, justifyContent: 'center' },
  track: { height: trackHeight, marginHorizontal: marker.size / 2, borderRadius: radii.full },
  markerRange: { ...StyleSheet.absoluteFill, end: marker.size },
  marker: {
    position: 'absolute',
    width: marker.size,
    height: marker.size,
    borderRadius: radii.full,
    borderWidth: marker.borderWidth,
  },
  names: { flexDirection: 'row', marginTop: space.s8 },
  name: { flex: 1 },
  rows: { paddingTop: rowsGap },
  toggleDivider: { marginTop: toggle.marginTop },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: toggle.iconGap,
    minHeight: toggle.minHeight,
  },
  toggleLabel: { flexShrink: 1, textAlign: 'center' },
});
