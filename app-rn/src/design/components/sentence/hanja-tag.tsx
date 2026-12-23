import { StyleSheet, View } from 'react-native';

import { openRing, type SheetPress, useSheetOpen } from '../../elements/open-ring';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { type HitSlop, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { type BadgeColors, dayKindBadgeColors } from '../../theme/day-kind-colors';
import { ohaengColorsOf } from '../../theme/ohaeng-colors';
import { useTheme } from '../../theme/theme';
import { type ColorTokens, radii, space } from '../../tokens/gen/tokens';

import { dayKindGlyphs } from './hanja-glyphs';

import type { components } from '@/core/api/gen/schema';

type DayKind = components['schemas']['DayKind'];
type FiveElement = components['schemas']['FiveElement'];

/**
 * 태그의 색. `term`은 사주 용어, 날의 성격은 그 값 그대로, `good`과 `bad`는 길흉입니다. 길흉은 명세
 * `tone.toneAllowedIn`의 컴포넌트 안에서만 씁니다.
 */
export type HanjaTagTone = 'term' | DayKind | 'good' | 'bad';

/** 크기. `compact`는 글줄 안에 놓는 작은 태그입니다(V119). */
export const hanjaTagSizes = {
  regular: {
    height: 30,
    glyph: 22,
    glyphFont: 12,
    paddingEnd: space.s12,
    gap: space.s4,
    type: 'labelMd',
  },
  compact: {
    height: 22,
    glyph: 16,
    glyphFont: 10,
    paddingEnd: space.s8,
    gap: space.s2,
    type: 'captionMd',
  },
} as const;

/** 불러오는 중 태그 자리의 폭. */
export const HANJA_TAG_SKELETON_WIDTH = 64;

/** 간지 글자의 오행(`variants.ganji` `ganjiGlyphs`). */
export const ganjiElements: ReadonlyMap<string, FiveElement> = new Map(
  (
    [
      ['wood', '甲乙寅卯'],
      ['fire', '丙丁巳午'],
      ['earth', '戊己辰戌丑未'],
      ['metal', '庚辛申酉'],
      ['water', '壬癸亥子'],
    ] as const
  ).flatMap(([element, glyphs]) => Array.from(glyphs, (glyph) => [glyph, element] as const)),
);

interface BaseProps {
  /** 원 안의 한자 한 글자. 장식이라 읽지 않습니다. */
  glyph: string;
  /** 이름. 길흉도 이 낱말로 전합니다. */
  label: string;
  size?: keyof typeof hanjaTagSizes;
  /** 이름 뒤에 붙는 수. 이름에 이어 읽습니다. */
  trailing?: string;
  /** 뜻 시트를 엽니다. 없으면 누를 수 없는 표시입니다. */
  onPress?: SheetPress;
  /** 누르는 자리를 넓힐 거리. 없으면 위아래로 44까지입니다. */
  hitSlop?: HitSlop;
}

export type HanjaTagProps = BaseProps &
  (
    | { variant?: 'default' | 'selected'; tone?: HanjaTagTone }
    /** 날의 성격을 강조하는 자리. */
    | { variant: 'emphasis'; tone: DayKind }
    /** 간지 한 글자. 글자의 오행 색을 씁니다. */
    | { variant: 'ganji'; tone?: never }
  );

interface TagColors extends BadgeColors {
  /** 원 안 한자의 색. */
  readonly glyph: string;
}

/**
 * 원 안의 한자 한 글자와 이름으로 된 알약(`hanja-tag`). 사주 용어는 어디서나 이 모양입니다(V70). 연 시트가 열린
 * 동안에는 고른 태그의 테두리를 두릅니다(V129).
 */
export function HanjaTag(props: HanjaTagProps) {
  const { label, size = 'regular', trailing, onPress, hitSlop } = props;
  const { colors } = useTheme();
  const { isOpen, press } = useSheetOpen(onPress);
  const spoken = trailing === undefined ? label : `${label} ${trailing}`;
  const pill = <Pill {...props} isSelected={isOpen || props.variant === 'selected'} />;

  if (!press) {
    return (
      <View accessible accessibilityLabel={spoken} style={styles.box}>
        {pill}
      </View>
    );
  }
  return (
    <InkPressable
      accessibilityLabel={spoken}
      onPress={press}
      hitSlop={hitSlop ?? verticalHitSlop(hanjaTagSizes[size].height)}
      inkColor={colorsOf(colors, props).fg}
      borderRadius={radii.full}
      style={styles.box}
    >
      {pill}
    </InkPressable>
  );
}

function Pill({ isSelected, ...props }: HanjaTagProps & { isSelected: boolean }) {
  const { glyph, label, size = 'regular', trailing } = props;
  const { colors } = useTheme();
  const { bg, fg, border, glyph: glyphColor } = colorsOf(colors, props);
  const { height, gap, paddingEnd, type, ...circle } = hanjaTagSizes[size];
  // 테두리는 안쪽에 그려 크기가 그대로입니다.
  const ring = isSelected ? openRing(colors) : border && { borderWidth: 1, borderColor: border };
  return (
    <View
      testID="hanja-tag-pill"
      style={[styles.pill, { minHeight: height, gap, paddingEnd, backgroundColor: bg }]}
    >
      <View
        testID="hanja-tag-glyph"
        style={[
          styles.circle,
          { width: circle.glyph, height: circle.glyph, backgroundColor: colors.bgSheet },
        ]}
      >
        <AppText
          type="hanjaPillar"
          size={circle.glyphFont}
          weight="700"
          color={glyphColor}
          scalesWithText={false}
        >
          {glyph}
        </AppText>
      </View>
      <AppText type={type} color={fg} numberOfLines={1} style={styles.name}>
        {label}
      </AppText>
      {trailing !== undefined && (
        <AppText
          type={type}
          color={colors.textSecondary}
          numberOfLines={1}
          ellipsizeMode="clip"
          style={styles.trailing}
        >
          {trailing}
        </AppText>
      )}
      {ring && <View testID="hanja-tag-ring" style={[styles.ring, ring]} />}
    </View>
  );
}

function colorsOf(colors: ColorTokens, props: HanjaTagProps): TagColors {
  if (props.variant === 'emphasis') {
    const badge = dayKindBadgeColors(colors, props.tone);
    // 용신의 날은 이름이 흰 글자라, 흰 원 안의 한자는 알약 바탕색입니다(V78).
    return { ...badge, glyph: props.tone === 'yongsin_day' ? colors.badgeGoodBg : badge.fg };
  }
  if (props.variant === 'ganji') {
    const element = ganjiElements.get(props.glyph);
    if (element) {
      const { bg, fg, border, glyph } = ohaengColorsOf(colors, element);
      return { bg, fg, glyph, ...(border !== null && { border }) };
    }
  }
  const tone = toneColors(colors, props.tone ?? 'term');
  return { ...tone, glyph: tone.fg };
}

function toneColors(colors: ColorTokens, tone: HanjaTagTone): BadgeColors {
  switch (tone) {
    case 'term':
      return { bg: colors.termBg, fg: colors.termFg };
    case 'gwiin_day':
    case 'yongsin_day':
    case 'good':
      return { bg: colors.tagGoodBg, fg: colors.tagGoodFg };
    case 'gisin_day':
    case 'bad':
      return { bg: colors.tagBadBg, fg: colors.tagBadFg };
    case 'ordinary_day':
      return { fg: colors.tagNeutralFg, border: colors.tagNeutralBorder };
  }
}

/** 날의 성격 태그. 오늘, 그날 시트, 일기 줄이 함께 씁니다. */
export const DayKindTag = ({
  kind,
  variant = 'default',
  ...props
}: Pick<BaseProps, 'label' | 'onPress'> & {
  kind: DayKind;
  variant?: 'default' | 'emphasis';
}) => <HanjaTag {...props} glyph={dayKindGlyphs[kind]} tone={kind} variant={variant} />;

/** 불러오는 중 태그 자리. */
export const HanjaTagSkeleton = ({ index = 0 }: { index?: number }) => (
  <SkeletonBone
    width={HANJA_TAG_SKELETON_WIDTH}
    height={hanjaTagSizes.regular.height}
    borderRadius={radii.full}
    index={index}
  />
);

const styles = StyleSheet.create({
  // 좁은 자리에서 이름이 말줄임되도록 줄어듭니다.
  box: { flexShrink: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: space.s4,
    borderRadius: radii.full,
  },
  circle: { borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
  name: { flexShrink: 1 },
  trailing: { fontVariant: ['tabular-nums'] },
  ring: { ...StyleSheet.absoluteFill, borderRadius: radii.full },
});
