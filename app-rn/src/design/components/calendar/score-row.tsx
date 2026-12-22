import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import { ReaderGroupName } from '../../elements/reader-group';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { HanjaTag, HanjaTagSkeleton } from '../sentence/hanja-tag';

import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

/** 점수 줄의 치수(`score-row` `parts`). */
export const scoreRow = {
  /** 색 규칙 표의 줄에는 최소 높이가 없습니다. */
  minHeight: 48,
  dotSize: 8,
  dotGap: space.s4,
  maxDots: 3,
} as const;

/** 부호. 뺌은 붙임표가 아니라 빼기 기호(U+2212)입니다. */
export const scoreSigns = { plus: '+', minus: '\u2212' } as const;

const DOTS_WIDTH = scoreRow.maxDots * scoreRow.dotSize + (scoreRow.maxDots - 1) * scoreRow.dotGap;

interface ScoreItemProps {
  /** 태그 원 안의 한자. */
  glyph: string;
  name: string;
  /** 0보다 크면 더함, 작으면 뺌입니다. */
  score: number;
}

/** 길흉판정 내역 한 줄(`score-row`의 `verdict`): 뜻 시트를 여는 태그, 짧은 뜻, 부호와 점. */
export function VerdictScoreRow({
  glyph,
  name,
  meaning,
  score,
  onTagPress,
}: ScoreItemProps & {
  meaning: string;
  /** 없으면 태그를 누를 수 없습니다. */
  onTagPress?: SheetPress | undefined;
}) {
  const { colors } = useTheme();
  const label = labelOf(useMessages(), [name, meaning], score);
  return (
    <View
      testID="score-row"
      style={[styles.row, styles.verdict]}
      {...(!onTagPress && { accessible: true, accessibilityLabel: label })}
    >
      {onTagPress && <ReaderGroupName label={label} />}
      <View style={styles.main}>
        {/* 태그는 남은 폭의 절반까지만 커지고, 나머지는 모두 뜻이 씁니다. */}
        <View {...(!onTagPress && hiddenFromReader)} style={styles.tag}>
          <HanjaTag
            glyph={glyph}
            label={name}
            tone={toneOf(score)}
            {...(onTagPress && { onPress: onTagPress })}
          />
        </View>
        <View {...hiddenFromReader} style={styles.meaning}>
          <AppText type="captionLg" color={colors.textSecondary} numberOfLines={2}>
            {meaning}
          </AppText>
        </View>
      </View>
      <ScoreDots score={score} />
    </View>
  );
}

/** 색 규칙 시트의 점수 표 한 줄(`score-row`의 `rule`): 태그와 점만 있고 누를 수 없습니다. */
export function RuleScoreRow({ glyph, name, score }: ScoreItemProps) {
  const label = labelOf(useMessages(), [name], score);
  return (
    <View
      testID="score-row"
      accessible
      accessibilityLabel={label}
      style={[styles.row, styles.rule]}
    >
      <View {...hiddenFromReader} style={styles.main}>
        <HanjaTag glyph={glyph} label={name} tone={toneOf(score)} />
      </View>
      <ScoreDots score={score} />
    </View>
  );
}

/** 부호와 점. 점 개수가 점수이고, 셋을 넘으면 뒤에 `+`를 붙입니다. */
function ScoreDots({ score }: { score: number }) {
  const { colors } = useTheme();
  const isPlus = score > 0;
  const backgroundColor = isPlus ? colors.badgeGoodBg : colors.textSecondary;
  return (
    <View {...hiddenFromReader} style={styles.dots}>
      <Sign>{isPlus ? scoreSigns.plus : scoreSigns.minus}</Sign>
      {Array.from({ length: dotCountOf(score) }, (_, index) => (
        <View key={index} testID="score-dot" style={[styles.dot, { backgroundColor }]} />
      ))}
      {Math.abs(score) > scoreRow.maxDots && <Sign>{scoreSigns.plus}</Sign>}
    </View>
  );
}

const Sign = ({ children }: { children: string }) => (
  <AppText type="labelLg" weight="700">
    {children}
  </AppText>
);

const dotCountOf = (score: number): number => Math.min(Math.abs(score), scoreRow.maxDots);

/** 태그의 색은 부호를 따릅니다. */
const toneOf = (score: number) => (score > 0 ? 'good' : 'bad');

/** "이름, 뜻, 좋은 쪽으로 2". 읽는 개수는 보이는 점과 같습니다. */
function labelOf(messages: Messages, words: readonly string[], score: number): string {
  const { daySheetVerdictItemPlus, daySheetVerdictItemMinus, a11yListSeparator } = messages;
  const change = score > 0 ? daySheetVerdictItemPlus : daySheetVerdictItemMinus;
  return [...words, change({ count: dotCountOf(score) })]
    .filter((word) => word !== '')
    .join(a11yListSeparator);
}

/** 불러오는 중 내역 한 줄 자리. */
export const ScoreRowSkeleton = ({ index = 0 }: { index?: number }) => (
  <View style={[styles.row, styles.verdict]}>
    <HanjaTagSkeleton index={index} />
    <View style={styles.main}>
      <SkeletonBone width="100%" borderRadius={radii.sm} index={index + 1} />
    </View>
    <SkeletonBone
      width={DOTS_WIDTH}
      height={scoreRow.dotSize}
      borderRadius={radii.full}
      index={index + 2}
    />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s12 },
  verdict: { minHeight: scoreRow.minHeight, paddingVertical: space.s12 },
  rule: { paddingVertical: space.s8 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  tag: { maxWidth: '50%' },
  meaning: { flex: 1, paddingStart: space.s12 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: scoreRow.dotGap },
  dot: { width: scoreRow.dotSize, height: scoreRow.dotSize, borderRadius: radii.full },
});
